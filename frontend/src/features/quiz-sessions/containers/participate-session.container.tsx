import { isApiError } from '@/shared/api/api-error';
import { QuestionContent, QuestionMedia } from '@/shared/ui/question-content';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Navigate, useLocation, useParams } from 'react-router-dom';
import { APP_ROUTES } from '@/config/app-routes';
import { cn } from '@/lib/cn';
import { AnswerInputView, type AnswerValue, isAnswered, toAnswerFields } from '@/features/quizzes';
import { parseEntityId } from '@/lib/entity-id';
import { MessageContentType, WebSocketAction } from '@/shared/api/realtime/realtime-codes';
import { realtimeClient } from '@/shared/api/realtime/realtime-client';
import { useRealtime } from '@/shared/api/realtime/use-realtime';
import { getGuestSession } from '@/shared/auth/guest-token-storage';
import { useSession } from '@/shared/auth/use-session';
import { CheckCircle2, Clock, Loader2, Send, Trophy, Users, XCircle } from '@/shared/icons';
import { notify } from '@/shared/notify';
import { Badge } from '@/shared/ui/badge';
import { Button } from '@/shared/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/shared/ui/card';
import { LoadError } from '@/shared/ui/load-error';
import { PageLoader } from '@/shared/ui/page-loader';
import { quizSessionsApi } from '../api/quiz-sessions.api';
import { QUIZ_SESSIONS_MESSAGES } from '../configurations/messages.const';
import { useSessionAnswerKey, useSessionResults } from '../hooks/quiz-sessions.queries';
import { useQuestionCountdown } from '../hooks/use-question-countdown';
import type {
	LiveQuestionResponse,
	QuizSessionParticipantJoinedMessage,
	QuizSessionParticipantResultResponse,
	QuizSessionScoreUpdatedMessage,
} from '../models/response/quiz-session.response';
import { AnswerKeyView } from '../views/answer-key.view';
import { QuestionCountdownView } from '../views/question-countdown.view';

type LivePhase = 'waiting' | 'question' | 'between' | 'ended';

/** Local time the question opened, so a late join still reports a sensible time taken. */
function questionStartedAt(question: LiveQuestionResponse): number {
	const elapsed =
		question.timeLimitSeconds - (question.remainingSeconds ?? question.timeLimitSeconds);
	return Date.now() - Math.max(0, elapsed) * 1000;
}

function liveQuestion(question: LiveQuestionResponse) {
	return {
		id: question.questionId,
		questionType: question.questionType,
		answers: question.answers,
		matchOptions: question.matchOptions ?? [],
	};
}

export function ParticipateSessionContainer() {
	const location = useLocation();
	const sessionId = parseEntityId(useParams<'sessionId'>().sessionId);
	const { isAuthenticated, isLoading: isAuthLoading, token: userToken } = useSession();

	const guestSession =
		!isAuthenticated && sessionId !== undefined ? getGuestSession(sessionId) : null;
	const isGuestMode = !isAuthenticated && Boolean(guestSession);
	const guestSessionId = isGuestMode ? sessionId : undefined;
	const activeToken = isAuthenticated ? userToken : guestSession?.token;
	const joinCode: string | undefined =
		(location.state as { joinCode?: string } | null)?.joinCode ?? guestSession?.joinCode;

	const [phase, setPhase] = useState<LivePhase>('waiting');
	const [isJoining, setIsJoining] = useState(true);
	const [joinError, setJoinError] = useState<string | null>(null);
	const [participants, setParticipants] = useState<QuizSessionParticipantJoinedMessage[]>([]);
	const [currentQuestion, setCurrentQuestion] = useState<LiveQuestionResponse | null>(null);
	const [answer, setAnswer] = useState<AnswerValue | undefined>(undefined);
	const [hasSubmitted, setHasSubmitted] = useState(false);
	const [isSubmitting, setIsSubmitting] = useState(false);
	const [feedback, setFeedback] = useState<{
		isCorrect: boolean;
		points: number;
		basePoints: number;
		timeBonus: number;
	} | null>(null);
	const [score, setScore] = useState(0);
	const [finalResults, setFinalResults] = useState<QuizSessionParticipantResultResponse[] | null>(
		null,
	);
	const questionStartedAtRef = useRef<number>(Date.now());
	const remainingSeconds = useQuestionCountdown(currentQuestion);
	// Only a participant who missed the question (or ran out of time) needs the right answer.
	const answerKeyQuery = useSessionAnswerKey(
		sessionId,
		currentQuestion?.questionId,
		phase === 'question' && remainingSeconds === 0 && feedback?.isCorrect !== true,
		guestSessionId,
	);
	const answerKey =
		answerKeyQuery.data?.questionId === currentQuestion?.questionId
			? answerKeyQuery.data
			: undefined;

	const resultsFallbackQuery = useSessionResults(
		sessionId,
		phase === 'ended' && !finalResults,
		guestSessionId,
	);

	useEffect(() => {
		if (resultsFallbackQuery.data && !finalResults) {
			setFinalResults(resultsFallbackQuery.data.participants);
		}
	}, [resultsFallbackQuery.data, finalResults]);

	const connectAndJoin = useCallback(async () => {
		if (!sessionId || !activeToken) return;
		setIsJoining(true);
		setJoinError(null);

		try {
			await realtimeClient.connect(activeToken);
			const res = await quizSessionsApi.join(sessionId, { joinCode }, guestSessionId);
			setScore(res.participant.score);
			setParticipants((prev) => {
				const map = new Map(prev.map((p) => [p.participantId, p]));
				map.set(res.participant.participantId, res.participant);
				return Array.from(map.values());
			});

			if (res.currentQuestion) {
				setCurrentQuestion(res.currentQuestion);
				questionStartedAtRef.current = questionStartedAt(res.currentQuestion);
				setPhase('question');
			}
		} catch (error) {
			setJoinError(
				isApiError(error)
					? error.message
					: QUIZ_SESSIONS_MESSAGES.participate.connectionErrorMessage,
			);
		} finally {
			setIsJoining(false);
		}
	}, [sessionId, activeToken, joinCode, guestSessionId]);

	useEffect(() => {
		if (!isAuthLoading && sessionId && activeToken) {
			void connectAndJoin();
		}
	}, [isAuthLoading, sessionId, activeToken, connectAndJoin]);

	useRealtime<unknown>(
		WebSocketAction.QuizSession,
		[
			MessageContentType.QuizSessionParticipantJoined,
			MessageContentType.QuizSessionParticipantLeft,
			MessageContentType.QuizSessionStarted,
			MessageContentType.QuizSessionQuestionStarted,
			MessageContentType.QuizSessionQuestionCompleted,
			MessageContentType.QuizSessionScoreUpdated,
			MessageContentType.QuizSessionCompleted,
			MessageContentType.QuizSessionEnded,
		],
		(payload, envelope) => {
			switch (envelope.data.messageContentType) {
				case MessageContentType.QuizSessionParticipantJoined: {
					const p = payload as QuizSessionParticipantJoinedMessage;
					setParticipants((prev) => {
						const map = new Map(prev.map((item) => [item.participantId, item]));
						map.set(p.participantId, p);
						return Array.from(map.values());
					});
					break;
				}
				case MessageContentType.QuizSessionParticipantLeft: {
					const p = payload as { participantId: number };
					setParticipants((prev) =>
						prev.filter((item) => item.participantId !== p.participantId),
					);
					break;
				}
				case MessageContentType.QuizSessionStarted:
					setPhase('between');
					break;
				case MessageContentType.QuizSessionQuestionStarted: {
					const q = payload as LiveQuestionResponse;
					setCurrentQuestion(q);
					setAnswer(undefined);
					setHasSubmitted(false);
					setFeedback(null);
					questionStartedAtRef.current = questionStartedAt(q);
					setPhase('question');
					break;
				}
				case MessageContentType.QuizSessionQuestionCompleted:
					setPhase('between');
					break;
				case MessageContentType.QuizSessionScoreUpdated: {
					const update = payload as QuizSessionScoreUpdatedMessage;
					setParticipants((prev) =>
						prev.map((p) =>
							p.participantId === update.participantId
								? { ...p, score: update.score }
								: p,
						),
					);
					break;
				}
				case MessageContentType.QuizSessionCompleted:
				case MessageContentType.QuizSessionEnded: {
					const completed = payload as {
						participants?: QuizSessionParticipantResultResponse[];
					} | null;
					if (completed?.participants) {
						setFinalResults(completed.participants);
					}
					setPhase('ended');
					break;
				}
			}
		},
		{
			enabled: Boolean(sessionId && activeToken),
			onReconnected: () => {
				if (sessionId && activeToken) {
					// A failed re-join means this participant no longer gets session pushes.
					quizSessionsApi
						.join(sessionId, { joinCode }, guestSessionId)
						.catch((error: unknown) => notify.error(error));
				}
			},
		},
	);

	if (isAuthLoading) {
		return <PageLoader />;
	}

	if (!isAuthenticated && !guestSession) {
		if (joinCode) {
			return <Navigate to={APP_ROUTES.joinSession(joinCode)} replace />;
		}
		return (
			<Navigate
				to={`${APP_ROUTES.login}?returnUrl=${encodeURIComponent(location.pathname)}`}
				replace
			/>
		);
	}

	if (!sessionId) {
		return (
			<div className="flex min-h-[calc(100dvh-3.5rem)] items-center justify-center p-4">
				<LoadError
					mode="page"
					title={QUIZ_SESSIONS_MESSAGES.join.notFoundTitle}
					message={QUIZ_SESSIONS_MESSAGES.join.notFoundMessage}
				/>
			</div>
		);
	}

	if (isJoining && phase !== 'ended') {
		return <PageLoader />;
	}

	if (joinError && phase !== 'ended') {
		return (
			<div className="flex min-h-[calc(100dvh-3.5rem)] items-center justify-center p-4">
				<LoadError
					mode="page"
					title={QUIZ_SESSIONS_MESSAGES.participate.connectionErrorTitle}
					message={joinError}
					onRetry={() => void connectAndJoin()}
				/>
			</div>
		);
	}

	const isTimeUp = remainingSeconds === 0;

	const handleSubmitAnswer = async () => {
		if (!currentQuestion || hasSubmitted || isTimeUp) return;
		const fields = toAnswerFields(liveQuestion(currentQuestion), answer);
		if (!fields) return;
		setIsSubmitting(true);
		const timeTaken = Math.max(
			1,
			Math.floor((Date.now() - questionStartedAtRef.current) / 1000),
		);
		try {
			const res = await quizSessionsApi.submitAnswer(
				sessionId,
				{
					questionId: currentQuestion.questionId,
					...fields,
					timeTaken,
				},
				guestSessionId,
			);
			setHasSubmitted(true);
			setScore(res.newScore);
			setFeedback({
				isCorrect: res.isCorrect,
				points: res.points,
				basePoints: res.basePoints,
				timeBonus: res.timeBonus,
			});
		} catch (error) {
			notify.error(error);
		} finally {
			setIsSubmitting(false);
		}
	};

	return (
		<div className="mx-auto flex min-h-[calc(100dvh-3.5rem)] max-w-2xl flex-col justify-center gap-4 p-4">
			<div className="flex items-center justify-between rounded-lg border border-border-default bg-surface px-4 py-3">
				<Badge variant="secondary">
					{QUIZ_SESSIONS_MESSAGES.participate.yourScore(score)}
				</Badge>
				<span
					aria-live="polite"
					aria-atomic="true"
					className="flex items-center gap-1.5 text-sm text-text-secondary"
				>
					<Users className="h-4 w-4" aria-hidden="true" />
					{QUIZ_SESSIONS_MESSAGES.participate.participantsCount(participants.length)}
				</span>
			</div>

			{phase === 'waiting' && (
				<Card className="border-border-default bg-surface text-center">
					<CardContent className="space-y-4 p-8">
						<Users className="mx-auto size-10 text-brand" aria-hidden="true" />
						<h1 aria-live="polite" className="text-xl font-bold text-text-primary">
							{QUIZ_SESSIONS_MESSAGES.participate.waitingTitle}
						</h1>
					</CardContent>
				</Card>
			)}

			{phase === 'between' && (
				<Card className="border-border-default bg-surface text-center">
					<CardContent className="space-y-3 p-8">
						<h1 aria-live="polite" className="text-xl font-bold text-text-primary">
							{QUIZ_SESSIONS_MESSAGES.participate.betweenQuestionsTitle}
						</h1>
					</CardContent>
				</Card>
			)}

			{phase === 'question' && currentQuestion && (
				<Card className="border-border-default bg-surface">
					<CardHeader>
						<Badge variant="outline" className="w-fit">
							{QUIZ_SESSIONS_MESSAGES.participate.questionNumber(
								currentQuestion.questionIndex,
							)}
						</Badge>
						<div
							role="heading"
							aria-level={3}
							className="min-w-0 text-lg font-semibold text-text-primary"
						>
							<QuestionContent question={currentQuestion} />
						</div>
						{remainingSeconds !== null && !feedback && !isTimeUp && (
							<QuestionCountdownView
								className="pt-2"
								remainingSeconds={remainingSeconds}
								timeLimitSeconds={currentQuestion.timeLimitSeconds}
							/>
						)}
					</CardHeader>

					<CardContent className="space-y-4">
						<QuestionMedia question={currentQuestion} />

						<AnswerInputView
							liveTiles
							key={currentQuestion.questionId}
							question={liveQuestion(currentQuestion)}
							value={answer}
							onChange={setAnswer}
							disabled={hasSubmitted || isSubmitting || isTimeUp}
							onSubmit={() => {
								if (isAnswered(liveQuestion(currentQuestion), answer)) {
									void handleSubmitAnswer();
								}
							}}
						/>

						{feedback ? (
							<div
								className={cn(
									'flex items-center gap-2 rounded-lg border p-3 text-sm font-medium',
									feedback.isCorrect
										? 'border-success bg-success-subtle text-success-foreground'
										: feedback.basePoints > 0
											? 'border-warning bg-warning-subtle text-warning-foreground'
											: 'border-danger bg-danger-subtle text-danger-foreground',
								)}
							>
								{feedback.isCorrect ? (
									<CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
								) : (
									<XCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
								)}
								<span>
									{feedback.isCorrect
										? QUIZ_SESSIONS_MESSAGES.participate.correctFeedback(
												feedback.points,
											)
										: feedback.basePoints > 0
											? QUIZ_SESSIONS_MESSAGES.participate.partialFeedback(
													feedback.points,
												)
											: QUIZ_SESSIONS_MESSAGES.participate.incorrectFeedback}
									{!feedback.isCorrect && !isTimeUp && (
										<span className="block text-xs font-normal">
											{QUIZ_SESSIONS_MESSAGES.participate.answerAfterTimeUp}
										</span>
									)}
									{feedback.timeBonus > 0 && (
										<span className="block text-xs font-normal">
											{QUIZ_SESSIONS_MESSAGES.participate.pointsBreakdown(
												feedback.basePoints,
												feedback.timeBonus,
											)}
										</span>
									)}
								</span>
							</div>
						) : isTimeUp ? (
							<div
								role="status"
								className="flex items-center gap-2 rounded-lg border border-border-default bg-surface-muted p-3 text-sm text-text-secondary"
							>
								<Clock className="h-4 w-4 shrink-0" aria-hidden="true" />
								<span>
									<span className="font-medium text-text-primary">
										{QUIZ_SESSIONS_MESSAGES.participate.timeUpTitle}.
									</span>{' '}
									{QUIZ_SESSIONS_MESSAGES.participate.timeUpMessage}
								</span>
							</div>
						) : (
							<Button
								type="button"
								disabled={
									!isAnswered(liveQuestion(currentQuestion), answer) ||
									isSubmitting
								}
								onClick={() => void handleSubmitAnswer()}
								className="min-h-12 w-full bg-brand text-brand-foreground hover:bg-brand-hover"
							>
								{isSubmitting ? (
									<Loader2
										className="mr-2 h-4 w-4 motion-safe:animate-spin"
										aria-hidden="true"
									/>
								) : (
									<Send className="mr-2 h-4 w-4" aria-hidden="true" />
								)}
								{isSubmitting
									? QUIZ_SESSIONS_MESSAGES.participate.submittingAnswerButton
									: QUIZ_SESSIONS_MESSAGES.participate.submitAnswerButton}
							</Button>
						)}

						{answerKey && <AnswerKeyView answerKey={answerKey} />}
					</CardContent>
				</Card>
			)}

			{phase === 'ended' && (
				<Card className="border-border-default bg-surface">
					<CardHeader className="text-center">
						<Trophy
							className="mx-auto mb-2 h-10 w-10 text-warning"
							aria-hidden="true"
						/>
						<CardTitle className="text-xl text-text-primary">
							{QUIZ_SESSIONS_MESSAGES.participate.endedTitle}
						</CardTitle>
					</CardHeader>
					<CardContent className="space-y-3">
						{(finalResults ?? []).map((entry) => (
							<div
								key={entry.participantId}
								className="flex items-center justify-between rounded-lg border border-border-subtle px-3 py-2 text-sm"
							>
								<span className="font-medium text-text-primary">
									#{entry.rank} {entry.username}
								</span>
								<Badge variant="secondary">
									{QUIZ_SESSIONS_MESSAGES.host.scoreLabel(entry.score)}
								</Badge>
							</div>
						))}
					</CardContent>
				</Card>
			)}
		</div>
	);
}

export default ParticipateSessionContainer;
