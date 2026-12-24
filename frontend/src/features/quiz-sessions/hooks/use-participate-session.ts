import { useCallback, useEffect, useRef, useState } from 'react';
import { type AnswerValue, toAnswerFields } from '@/features/quizzes';
import { isApiError } from '@/shared/api/api-error';
import { MessageContentType, WebSocketAction } from '@/shared/api/realtime/realtime-codes';
import { realtimeClient } from '@/shared/api/realtime/realtime-client';
import { useRealtime } from '@/shared/api/realtime/use-realtime';
import { notify } from '@/shared/notify';
import { quizSessionsApi } from '../api/quiz-sessions.api';
import { QUIZ_SESSIONS_MESSAGES } from '../configurations/messages.const';
import type {
	CurrentQuestionSubmissionResponse,
	JoinQuizSessionResponse,
	LiveQuestionResponse,
	QuizSessionCompletedMessage,
	QuizSessionParticipantJoinedMessage,
	QuizSessionParticipantResultResponse,
	QuizSessionScoreUpdatedMessage,
} from '../models/response/quiz-session.response';
import {
	applyScoreUpdate,
	type LiveParticipant,
	toLiveParticipants,
	removeParticipant,
	upsertParticipant,
} from '../utils/live-participants.utility';
import { useSessionAnswerKey, useSessionResults } from './quiz-sessions.queries';
import { useQuestionCountdown } from './use-question-countdown';

export type LivePhase = 'waiting' | 'question' | 'between' | 'ended';

export interface AnswerFeedback {
	isCorrect: boolean;
	points: number;
	basePoints: number;
	timeBonus: number;
}

function draftStorageKey(sessionId: number, questionId: number): string {
	return `quizmate:live-draft:${sessionId}:${questionId}`;
}

function readDraftAnswer(
	sessionId: number | undefined,
	questionId: number,
): AnswerValue | undefined {
	if (!sessionId) return undefined;
	try {
		const raw = window.sessionStorage.getItem(draftStorageKey(sessionId, questionId));
		return raw ? (JSON.parse(raw) as AnswerValue) : undefined;
	} catch {
		return undefined; // Storage may be unavailable or contain malformed data.
	}
}

function writeDraftAnswer(
	sessionId: number | undefined,
	questionId: number,
	value: AnswerValue | undefined,
): void {
	if (!sessionId) return;
	try {
		const key = draftStorageKey(sessionId, questionId);
		if (value === undefined) {
			window.sessionStorage.removeItem(key);
		} else {
			window.sessionStorage.setItem(key, JSON.stringify(value));
		}
	} catch {
		// Ignore storage quota or restricted context errors.
	}
}

function clearDraftAnswer(sessionId: number | undefined, questionId: number | undefined): void {
	if (!sessionId || !questionId) return;
	try {
		window.sessionStorage.removeItem(draftStorageKey(sessionId, questionId));
	} catch {
		// Ignore storage errors in restricted contexts.
	}
}

const PARTICIPANT_MESSAGE_CODES = [
	MessageContentType.QuizSessionParticipantJoined,
	MessageContentType.QuizSessionParticipantLeft,
	MessageContentType.QuizSessionStarted,
	MessageContentType.QuizSessionQuestionStarted,
	MessageContentType.QuizSessionQuestionCompleted,
	MessageContentType.QuizSessionScoreUpdated,
	MessageContentType.QuizSessionCompleted,
	MessageContentType.QuizSessionEnded,
];

/** Local time the question opened, so a late join still reports a sensible time taken. */
function questionStartedAt(question: LiveQuestionResponse): number {
	const elapsed =
		question.timeLimitSeconds - (question.remainingSeconds ?? question.timeLimitSeconds);
	return Date.now() - Math.max(0, elapsed) * 1000;
}

/** The shape the shared answer input and answer helpers expect. */
export function liveQuestion(question: LiveQuestionResponse) {
	return {
		id: question.questionId,
		questionType: question.questionType,
		answers: question.answers,
		matchOptions: question.matchOptions ?? [],
	};
}

export interface UseParticipateSessionOptions {
	sessionId: number | undefined;
	token: string | null | undefined;
	joinCode: string | undefined;
	/** Set for a guest, whose requests carry the session's guest token. */
	guestSessionId: number | undefined;
	enabled: boolean;
}

/**
 * A participant's view of a live session: joins, follows the session's pushes and submits answers.
 * A re-join after a reconnect brings back the open question, whose push may have been missed.
 */
export function useParticipateSession({
	sessionId,
	token,
	joinCode,
	guestSessionId,
	enabled,
}: UseParticipateSessionOptions) {
	const [phase, setPhase] = useState<LivePhase>('waiting');
	const [isJoining, setIsJoining] = useState(true);
	const [joinError, setJoinError] = useState<string | null>(null);
	const rosterChanges = useRef<Map<number, LiveParticipant | null> | null>(null);
	const [participants, setParticipants] = useState<LiveParticipant[]>([]);
	const [currentQuestion, setCurrentQuestion] = useState<LiveQuestionResponse | null>(null);
	const [answer, setAnswer] = useState<AnswerValue | undefined>(undefined);
	const [hasSubmitted, setHasSubmitted] = useState(false);
	const [isSubmitting, setIsSubmitting] = useState(false);
	const [feedback, setFeedback] = useState<AnswerFeedback | null>(null);
	const [playerId, setPlayerId] = useState<number>();
	const [sessionInfo, setSessionInfo] = useState<{ hostId: number; questionCount: number }>();
	const [score, setScore] = useState<number>();
	const [offline, setOffline] = useState(!navigator.onLine);
	const [pushedResults, setPushedResults] = useState<
		QuizSessionParticipantResultResponse[] | null
	>(null);
	const questionStartedAtRef = useRef<number>(Date.now());
	const currentQuestionIdRef = useRef<number | undefined>(undefined);
	const remainingSeconds = useQuestionCountdown(currentQuestion);
	const isTimeUp = remainingSeconds === 0;

	const openQuestion = useCallback(
		(question: LiveQuestionResponse, submission?: CurrentQuestionSubmissionResponse | null) => {
			if (submission) {
				setHasSubmitted(true);
				setFeedback({
					isCorrect: submission.isCorrect,
					points: submission.points,
					basePoints: submission.points,
					timeBonus: 0,
				});
				setAnswer(undefined);
				clearDraftAnswer(sessionId, question.questionId);
			} else if (currentQuestionIdRef.current !== question.questionId) {
				setAnswer(readDraftAnswer(sessionId, question.questionId));
				setHasSubmitted(false);
				setFeedback(null);
			}
			currentQuestionIdRef.current = question.questionId;
			setCurrentQuestion(question);
			questionStartedAtRef.current = questionStartedAt(question);
			setPhase('question');
		},
		[sessionId],
	);

	const updateAnswer = useCallback(
		(nextAnswer: AnswerValue | undefined) => {
			setAnswer(nextAnswer);
			if (sessionId && currentQuestion && !hasSubmitted) {
				writeDraftAnswer(sessionId, currentQuestion.questionId, nextAnswer);
			}
		},
		[currentQuestion, hasSubmitted, sessionId],
	);

	const applyJoin = useCallback(
		(joined: JoinQuizSessionResponse) => {
			setPlayerId(joined.participant.participantId);
			setScore(joined.participant.score);
			setParticipants((prev) => upsertParticipant(prev, joined.participant));
			if (joined.currentQuestion) {
				openQuestion(joined.currentQuestion, joined.currentQuestionSubmission);
			}
		},
		[openQuestion],
	);

	// Join returns only the current player. Earlier arrivals never replay their join event.
	const joinAndSync = useCallback(async () => {
		if (!sessionId) return;
		try {
			applyJoin(await quizSessionsApi.join(sessionId, { joinCode }, guestSessionId));
		} catch (error) {
			if (!isApiError(error) || error.status !== 409) throw error;
			const details = await quizSessionsApi.getById(sessionId, guestSessionId);
			if (details.status !== 'Completed') throw error;
			clearDraftAnswer(sessionId, currentQuestionIdRef.current);
			setParticipants(toLiveParticipants(details));
			setPhase('ended');
			return;
		}
		// Reapply arrivals and departures that raced the snapshot, even on simultaneous reloads.
		const changes = new Map<number, LiveParticipant | null>();
		rosterChanges.current = changes;
		void quizSessionsApi
			.getById(sessionId, guestSessionId)
			.then((details) => {
				if (changes !== rosterChanges.current) return;
				setSessionInfo({ hostId: details.hostId, questionCount: details.questionCount });
				const roster = new Map(
					toLiveParticipants(details).map((p) => [p.participantId, p]),
				);
				for (const [id, player] of changes) {
					if (player) roster.set(id, player);
					else roster.delete(id);
				}
				setParticipants([...roster.values()]);
			})
			.catch(() => {
				// A roster refresh failure must not block a player who already joined.
			})
			.finally(() => {
				if (rosterChanges.current === changes) rosterChanges.current = null;
			});
	}, [applyJoin, guestSessionId, joinCode, sessionId]);

	const connectAndJoin = useCallback(async () => {
		if (!sessionId || !token) return;
		setIsJoining(true);
		setJoinError(null);
		try {
			await realtimeClient.connect(token);
			await joinAndSync();
		} catch (error) {
			setJoinError(
				isApiError(error)
					? error.message
					: QUIZ_SESSIONS_MESSAGES.participate.connectionErrorMessage,
			);
		} finally {
			setIsJoining(false);
		}
	}, [joinAndSync, sessionId, token]);

	useEffect(() => {
		if (enabled && sessionId && token) void connectAndJoin();
	}, [connectAndJoin, enabled, sessionId, token]);

	// A short outage can queue a question push without reconnecting the socket.
	// Re-read the server countdown in that case, too.
	useEffect(() => {
		if (!enabled || !token || !sessionId || phase === 'ended') return;
		const lost = () => setOffline(true);
		const restored = () => {
			setOffline(false);
			if (realtimeClient.connectionId) {
				void joinAndSync().catch((error: unknown) => notify.error(error));
			}
		};
		window.addEventListener('offline', lost);
		window.addEventListener('online', restored);
		return () => {
			window.removeEventListener('offline', lost);
			window.removeEventListener('online', restored);
		};
	}, [enabled, token, sessionId, phase, joinAndSync]);

	useRealtime<unknown>(
		WebSocketAction.QuizSession,
		PARTICIPANT_MESSAGE_CODES,
		(payload, envelope) => {
			switch (envelope.data.messageContentType) {
				case MessageContentType.QuizSessionParticipantJoined: {
					const joined = payload as QuizSessionParticipantJoinedMessage;
					rosterChanges.current?.set(joined.participantId, joined);
					setParticipants((prev) => upsertParticipant(prev, joined));
					break;
				}
				case MessageContentType.QuizSessionParticipantLeft: {
					const { participantId } = payload as { participantId: number };
					rosterChanges.current?.set(participantId, null);
					setParticipants((prev) => removeParticipant(prev, participantId));
					break;
				}
				case MessageContentType.QuizSessionStarted:
				case MessageContentType.QuizSessionQuestionCompleted:
					setPhase('between');
					break;
				case MessageContentType.QuizSessionQuestionStarted:
					openQuestion(payload as LiveQuestionResponse);
					break;
				case MessageContentType.QuizSessionScoreUpdated:
					setParticipants((prev) =>
						applyScoreUpdate(prev, payload as QuizSessionScoreUpdatedMessage),
					);
					break;
				case MessageContentType.QuizSessionCompleted:
				case MessageContentType.QuizSessionEnded: {
					// Completed carries the standings; Ended does not, so they are loaded instead.
					const results = (payload as Partial<QuizSessionCompletedMessage> | null)
						?.results;
					clearDraftAnswer(sessionId, currentQuestionIdRef.current);
					if (results?.participants) setPushedResults(results.participants);
					setPhase('ended');
					break;
				}
			}
		},
		{
			enabled: Boolean(enabled && sessionId && token),
			onReconnected: () => {
				if (!sessionId || !token) return;
				// A failed re-join means this participant no longer gets session pushes.
				joinAndSync().catch((error: unknown) => notify.error(error));
			},
		},
	);

	// Only a participant who missed the question (or ran out of time) needs the right answer.
	const answerKeyQuery = useSessionAnswerKey(
		sessionId,
		currentQuestion?.questionId,
		phase === 'question' && isTimeUp && feedback?.isCorrect !== true,
		guestSessionId,
	);
	const answerKey =
		answerKeyQuery.data?.questionId === currentQuestion?.questionId
			? answerKeyQuery.data
			: undefined;

	const resultsQuery = useSessionResults(
		sessionId,
		phase === 'ended' && !pushedResults,
		guestSessionId,
	);
	const finalResults = pushedResults ?? resultsQuery.data?.participants ?? null;

	const submitAnswer = async (selected: AnswerValue | undefined = answer) => {
		if (!sessionId || !currentQuestion || hasSubmitted || isSubmitting || isTimeUp) return;
		const fields = toAnswerFields(liveQuestion(currentQuestion), selected);
		if (!fields) return;
		setIsSubmitting(true);
		const timeTaken = Math.max(
			1,
			Math.floor((Date.now() - questionStartedAtRef.current) / 1000),
		);
		try {
			const result = await quizSessionsApi.submitAnswer(
				sessionId,
				{ questionId: currentQuestion.questionId, ...fields, timeTaken },
				guestSessionId,
			);
			setHasSubmitted(true);
			clearDraftAnswer(sessionId, currentQuestion.questionId);
			setScore(result.newScore);
			setParticipants((prev) =>
				prev.map((p) =>
					p.participantId === playerId ? { ...p, score: result.newScore } : p,
				),
			);
			setFeedback({
				isCorrect: result.isCorrect,
				points: result.points,
				basePoints: result.basePoints,
				timeBonus: result.timeBonus,
			});
		} catch (error) {
			if (
				isApiError(error) &&
				error.status === 409 &&
				/already answered/i.test(error.detail ?? error.message)
			) {
				setHasSubmitted(true);
				clearDraftAnswer(sessionId, currentQuestion.questionId);
				notify.error(QUIZ_SESSIONS_MESSAGES.participate.alreadyAnswered);
			} else {
				notify.error(error);
			}
		} finally {
			setIsSubmitting(false);
		}
	};

	const standings = participants
		.filter((p) => p.userId !== sessionInfo?.hostId)
		.sort(
			(a, b) =>
				b.score - a.score ||
				Date.parse(a.joinedAt) - Date.parse(b.joinedAt) ||
				a.participantId - b.participantId,
		);
	const position = standings.findIndex((p) => p.participantId === playerId);
	return {
		rank: sessionInfo && position >= 0 ? position + 1 : undefined,
		playerName: standings[position]?.username,
		questionCount: sessionInfo?.questionCount,
		phase,
		isJoining,
		joinError,
		offline,
		participantCount: finalResults?.length ?? participants.length,
		currentQuestion,
		remainingSeconds,
		isTimeUp,
		answer,
		setAnswer: updateAnswer,
		hasSubmitted,
		isSubmitting,
		feedback,
		answerKey,
		score,
		finalResults,
		submitAnswer,
		retry: connectAndJoin,
	};
}
