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
	const [participants, setParticipants] = useState<LiveParticipant[]>([]);
	const [currentQuestion, setCurrentQuestion] = useState<LiveQuestionResponse | null>(null);
	const [answer, setAnswer] = useState<AnswerValue | undefined>(undefined);
	const [hasSubmitted, setHasSubmitted] = useState(false);
	const [isSubmitting, setIsSubmitting] = useState(false);
	const [feedback, setFeedback] = useState<AnswerFeedback | null>(null);
	const [score, setScore] = useState(0);
	const [pushedResults, setPushedResults] = useState<
		QuizSessionParticipantResultResponse[] | null
	>(null);
	const questionStartedAtRef = useRef<number>(Date.now());
	const currentQuestionIdRef = useRef<number | undefined>(undefined);
	const remainingSeconds = useQuestionCountdown(currentQuestion);
	const isTimeUp = remainingSeconds === 0;

	const openQuestion = useCallback((question: LiveQuestionResponse) => {
		// The same question again (a re-join) keeps what was typed or submitted.
		if (currentQuestionIdRef.current !== question.questionId) {
			setAnswer(undefined);
			setHasSubmitted(false);
			setFeedback(null);
		}
		currentQuestionIdRef.current = question.questionId;
		setCurrentQuestion(question);
		questionStartedAtRef.current = questionStartedAt(question);
		setPhase('question');
	}, []);

	const applyJoin = useCallback(
		(joined: JoinQuizSessionResponse) => {
			setScore(joined.participant.score);
			setParticipants((prev) => upsertParticipant(prev, joined.participant));
			if (joined.currentQuestion) openQuestion(joined.currentQuestion);
		},
		[openQuestion],
	);

	const connectAndJoin = useCallback(async () => {
		if (!sessionId || !token) return;
		setIsJoining(true);
		setJoinError(null);
		try {
			await realtimeClient.connect(token);
			applyJoin(await quizSessionsApi.join(sessionId, { joinCode }, guestSessionId));
		} catch (error) {
			setJoinError(
				isApiError(error)
					? error.message
					: QUIZ_SESSIONS_MESSAGES.participate.connectionErrorMessage,
			);
		} finally {
			setIsJoining(false);
		}
	}, [applyJoin, guestSessionId, joinCode, sessionId, token]);

	useEffect(() => {
		if (enabled && sessionId && token) void connectAndJoin();
	}, [connectAndJoin, enabled, sessionId, token]);

	useRealtime<unknown>(
		WebSocketAction.QuizSession,
		PARTICIPANT_MESSAGE_CODES,
		(payload, envelope) => {
			switch (envelope.data.messageContentType) {
				case MessageContentType.QuizSessionParticipantJoined:
					setParticipants((prev) =>
						upsertParticipant(prev, payload as QuizSessionParticipantJoinedMessage),
					);
					break;
				case MessageContentType.QuizSessionParticipantLeft:
					setParticipants((prev) =>
						removeParticipant(
							prev,
							(payload as { participantId: number }).participantId,
						),
					);
					break;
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
				quizSessionsApi
					.join(sessionId, { joinCode }, guestSessionId)
					.then(applyJoin)
					.catch((error: unknown) => notify.error(error));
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

	const submitAnswer = async () => {
		if (!sessionId || !currentQuestion || hasSubmitted || isTimeUp) return;
		const fields = toAnswerFields(liveQuestion(currentQuestion), answer);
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
			setScore(result.newScore);
			setFeedback({
				isCorrect: result.isCorrect,
				points: result.points,
				basePoints: result.basePoints,
				timeBonus: result.timeBonus,
			});
		} catch (error) {
			notify.error(error);
		} finally {
			setIsSubmitting(false);
		}
	};

	return {
		phase,
		isJoining,
		joinError,
		participantCount: participants.length,
		currentQuestion,
		remainingSeconds,
		isTimeUp,
		answer,
		setAnswer,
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
