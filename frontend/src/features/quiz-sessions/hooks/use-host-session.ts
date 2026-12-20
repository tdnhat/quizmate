import { useCallback, useEffect, useRef, useState } from 'react';
import { ApiError } from '@/shared/api/api-error';
import { MessageContentType, WebSocketAction } from '@/shared/api/realtime/realtime-codes';
import { realtimeClient } from '@/shared/api/realtime/realtime-client';
import { useRealtime } from '@/shared/api/realtime/use-realtime';
import { useSession } from '@/shared/auth/use-session';
import { quizSessionsApi } from '../api/quiz-sessions.api';
import { QUIZ_SESSIONS_MESSAGES } from '../configurations/messages.const';
import type {
	LiveQuestionResponse,
	QuizSessionDetailsResponse,
	QuizSessionParticipantJoinedMessage,
	QuizSessionScoreUpdatedMessage,
} from '../models/response/quiz-session.response';
import {
	applyScoreUpdate,
	type LiveParticipant,
	removeParticipant,
	toLiveParticipants,
	upsertParticipant,
} from '../utils/live-participants.utility';

export type HostPhase = 'lobby' | 'active' | 'ended';

const FALLBACK_REFRESH_MS = 5000;

const HOST_MESSAGE_CODES = [
	MessageContentType.QuizSessionParticipantJoined,
	MessageContentType.QuizSessionParticipantLeft,
	MessageContentType.QuizSessionStarted,
	MessageContentType.QuizSessionQuestionStarted,
	MessageContentType.QuizSessionScoreUpdated,
	MessageContentType.QuizSessionCompleted,
	MessageContentType.QuizSessionEnded,
];

function phaseFromStatus(status: string): HostPhase {
	if (status === 'Active') return 'active';
	if (status === 'Completed') return 'ended';
	return 'lobby';
}

/**
 * The host's view of a live session: a snapshot from the API kept current by realtime pushes.
 * The state is a projection of events, not a cacheable server read, so it lives here rather than
 * in the Query cache. Without realtime it polls the snapshot instead.
 */
export function useHostSession(sessionId: number | undefined) {
	const { token } = useSession();
	const [session, setSession] = useState<QuizSessionDetailsResponse | null>(null);
	const [participants, setParticipants] = useState<LiveParticipant[]>([]);
	const [phase, setPhase] = useState<HostPhase>('lobby');
	const [currentQuestion, setCurrentQuestion] = useState<LiveQuestionResponse | null>(null);
	const [currentQuestionIndex, setCurrentQuestionIndex] = useState(-1);
	const [isLoading, setIsLoading] = useState(true);
	const [error, setError] = useState<string | null>(null);
	const [isLive, setIsLive] = useState(false);
	// Participants who answered the open question, from score pushes; resets per question.
	const [answeredIds, setAnsweredIds] = useState<ReadonlySet<number>>(() => new Set());
	const initializedRef = useRef(false);
	const currentQuestionIdRef = useRef<number | null>(null);
	const phaseRef = useRef<HostPhase>('lobby');
	phaseRef.current = phase;

	const applyDetails = useCallback((details: QuizSessionDetailsResponse) => {
		setSession(details);
		setParticipants(toLiveParticipants(details));
		setPhase(phaseFromStatus(details.status));
		setCurrentQuestionIndex(details.currentQuestionIndex);
	}, []);

	const refreshDetails = useCallback(async (): Promise<QuizSessionDetailsResponse | null> => {
		if (!sessionId) return null;
		try {
			const details = await quizSessionsApi.getById(sessionId);
			applyDetails(details);
			return details;
		} catch {
			// A failed refresh keeps the last known state; the caller reports its own error.
			return null;
		}
	}, [applyDetails, sessionId]);

	// The host is not a participant, so it follows the session through its own subscription.
	const subscribeHost = useCallback(async () => {
		if (!token || !sessionId) return;
		try {
			await realtimeClient.connect(token);
			const subscription = await quizSessionsApi.subscribeHost(sessionId);
			currentQuestionIdRef.current = subscription.currentQuestion?.questionId ?? null;
			setCurrentQuestion(subscription.currentQuestion);
			if (subscription.currentQuestion) {
				setCurrentQuestionIndex(subscription.currentQuestion.questionIndex);
			}
			setIsLive(true);
		} catch (err) {
			setIsLive(false);
			// Anyone in the session can read it; only the host may follow it.
			if (err instanceof ApiError && err.status === 403) {
				setError(QUIZ_SESSIONS_MESSAGES.host.sessionNotFound);
			}
			// Otherwise the persistent polling notice already explains the connection failure.
		}
	}, [sessionId, token]);

	const load = useCallback(async () => {
		if (!token) return;
		if (!sessionId) {
			setError(QUIZ_SESSIONS_MESSAGES.host.sessionNotFound);
			setIsLoading(false);
			return;
		}
		setIsLoading(true);
		setError(null);
		try {
			applyDetails(await quizSessionsApi.getById(sessionId));
		} catch (err) {
			setError(
				err instanceof Error ? err.message : QUIZ_SESSIONS_MESSAGES.host.sessionNotFound,
			);
			setIsLoading(false);
			return;
		}
		setIsLoading(false);
		await subscribeHost();
	}, [applyDetails, sessionId, subscribeHost, token]);

	useEffect(() => {
		if (initializedRef.current) return;
		initializedRef.current = true;
		void load();
	}, [load]);

	// Without realtime (hub down or an API that predates host subscriptions) keep the lobby and phase current.
	useEffect(() => {
		if (isLive || !session || phase === 'ended') return;
		const timer = window.setInterval(() => void refreshDetails(), FALLBACK_REFRESH_MS);
		return () => window.clearInterval(timer);
	}, [isLive, phase, refreshDetails, session]);

	useRealtime<unknown>(
		WebSocketAction.QuizSession,
		HOST_MESSAGE_CODES,
		(payload, envelope) => {
			switch (envelope.data.messageContentType) {
				case MessageContentType.QuizSessionParticipantJoined:
					setParticipants((prev) =>
						upsertParticipant(prev, payload as QuizSessionParticipantJoinedMessage),
					);
					break;
				case MessageContentType.QuizSessionParticipantLeft:
					if (phaseRef.current !== 'ended') {
						setParticipants((prev) =>
							removeParticipant(
								prev,
								(payload as { participantId: number }).participantId,
							),
						);
					}
					break;
				case MessageContentType.QuizSessionStarted:
					setPhase((prev) => (prev === 'ended' ? prev : 'active'));
					break;
				case MessageContentType.QuizSessionQuestionStarted: {
					const question = payload as LiveQuestionResponse;
					if (currentQuestionIdRef.current !== question.questionId) {
						currentQuestionIdRef.current = question.questionId;
						setAnsweredIds(new Set());
					}
					setCurrentQuestion(question);
					setCurrentQuestionIndex(question.questionIndex);
					setPhase('active');
					break;
				}
				case MessageContentType.QuizSessionScoreUpdated: {
					const update = payload as QuizSessionScoreUpdatedMessage;
					setAnsweredIds((prev) => new Set(prev).add(update.participantId));
					setParticipants((prev) => applyScoreUpdate(prev, update));
					break;
				}
				case MessageContentType.QuizSessionCompleted:
				case MessageContentType.QuizSessionEnded:
					currentQuestionIdRef.current = null;
					setCurrentQuestion(null);
					setPhase('ended');
					break;
			}
		},
		{
			enabled: Boolean(session?.id),
			// A reconnect gets a new connection id, which must be subscribed again.
			onReconnected: () => {
				void refreshDetails();
				void subscribeHost();
			},
		},
	);

	const retry = useCallback(() => void load(), [load]);

	return {
		session,
		participants,
		phase,
		currentQuestion,
		currentQuestionIndex,
		totalQuestions: session?.questionCount ?? 0,
		answeredCount: answeredIds.size,
		isLoading,
		isLive,
		error,
		refreshDetails,
		retry,
	};
}
