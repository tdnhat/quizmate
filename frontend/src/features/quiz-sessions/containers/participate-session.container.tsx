import { useCallback, useEffect, useRef, useState } from 'react';
import { Navigate, useLocation, useParams } from 'react-router-dom';
import { APP_ROUTES } from '@/config/app-routes';
import { cn } from '@/lib/cn';
import {
	AnswerInputView,
	type AnswerValue,
	isAnswered,
	toAnswerFields,
} from '@/features/quizzes';
import { parseEntityId } from '@/lib/entity-id';
import { MessageContentType, WebSocketAction } from '@/shared/api/realtime/realtime-codes';
import { realtimeClient } from '@/shared/api/realtime/realtime-client';
import { useRealtime } from '@/shared/api/realtime/use-realtime';
import { getGuestSession } from '@/shared/auth/guest-token-storage';
import { useSession } from '@/shared/auth/use-session';
import { CheckCircle2, Loader2, Send, Trophy, Users, XCircle } from '@/shared/icons';
import { notify } from '@/shared/notify';
import { Badge } from '@/shared/ui/badge';
import { Button } from '@/shared/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/shared/ui/card';
import { LoadError } from '@/shared/ui/load-error';
import { PageLoader } from '@/shared/ui/page-loader';
import { quizSessionsApi } from '../api/quiz-sessions.api';
import { QUIZ_SESSIONS_MESSAGES } from '../configurations/messages.const';
import { useSessionResults } from '../hooks/quiz-sessions.queries';
import type {
	LiveQuestionResponse,
	QuizSessionParticipantJoinedMessage,
	QuizSessionParticipantResultResponse,
} from '../models/response/quiz-session.response';

type LivePhase = 'waiting' | 'question' | 'between' | 'ended';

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
	} | null>(null);
	const [score, setScore] = useState(0);
	const [finalResults, setFinalResults] = useState<QuizSessionParticipantResultResponse[] | null>(
		null,
	);
	const questionStartedAtRef = useRef<number>(Date.now());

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
				questionStartedAtRef.current = Date.now();
				setPhase('question');
			}
		} catch (error) {
			setJoinError(
				error instanceof Error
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
					questionStartedAtRef.current = Date.now();
					setPhase('question');
					break;
				}
				case MessageContentType.QuizSessionQuestionCompleted:
					setPhase('between');
					break;
				case MessageContentType.QuizSessionScoreUpdated: {
					const update = payload as { participantId: number; newScore: number };
					setParticipants((prev) =>
						prev.map((p) =>
							p.participantId === update.participantId
								? { ...p, score: update.newScore }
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
			<div className="flex min-h-screen items-center justify-center p-4">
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
			<div className="flex min-h-screen items-center justify-center p-4">
				<LoadError
					mode="page"
					title={QUIZ_SESSIONS_MESSAGES.participate.connectionErrorTitle}
					message={joinError}
					onRetry={() => void connectAndJoin()}
				/>
			</div>
		);
	}

	const handleSubmitAnswer = async () => {
		if (!currentQuestion || hasSubmitted) return;
		const fields = toAnswerFields(liveQuestion(currentQuestion), answer);
		if (!fields) return;
		setIsSubmitting(true);
		const timeTaken = Math.max(1, Math.floor((Date.now() - questionStartedAtRef.current) / 1000));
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
			});
		} catch (error) {
			notify.error(error);
		} finally {
			setIsSubmitting(false);
		}
	};

	return (
		<div className="mx-auto flex min-h-screen max-w-2xl flex-col justify-center gap-4 p-4">
			<div className="flex items-center justify-between rounded-lg border border-border-default bg-surface px-4 py-3">
				<Badge variant="secondary">
					{QUIZ_SESSIONS_MESSAGES.participate.yourScore(score)}
				</Badge>
				<span className="flex items-center gap-1.5 text-xs text-text-secondary">
					<Users className="h-4 w-4" aria-hidden="true" />
					{QUIZ_SESSIONS_MESSAGES.participate.participantsCount(participants.length)}
				</span>
			</div>

			{phase === 'waiting' && (
				<Card className="border-border-default bg-surface text-center">
					<CardContent className="space-y-4 p-8">
						<Loader2
							className="mx-auto h-10 w-10 animate-spin text-brand"
							aria-hidden="true"
						/>
						<h1 className="text-xl font-bold text-text-primary">
							{QUIZ_SESSIONS_MESSAGES.participate.waitingTitle}
						</h1>
					</CardContent>
				</Card>
			)}

			{phase === 'between' && (
				<Card className="border-border-default bg-surface text-center">
					<CardContent className="space-y-3 p-8">
						<h1 className="text-xl font-bold text-text-primary">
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
						<CardTitle className="pt-1 text-lg text-text-primary">
							{currentQuestion.text}
						</CardTitle>
					</CardHeader>

					<CardContent className="space-y-4">
						{currentQuestion.imageUrl && (
							<img
								src={currentQuestion.imageUrl}
								alt={currentQuestion.text}
								className="max-h-56 w-full rounded-lg object-contain"
							/>
						)}

						{currentQuestion.audioUrl && (
							<audio controls src={currentQuestion.audioUrl} className="w-full">
								<track kind="captions" />
							</audio>
						)}

						<AnswerInputView
							key={currentQuestion.questionId}
							question={liveQuestion(currentQuestion)}
							value={answer}
							onChange={setAnswer}
							disabled={hasSubmitted || isSubmitting}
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
								</span>
							</div>
						) : (
							<Button
								type="button"
								disabled={
									!isAnswered(liveQuestion(currentQuestion), answer) || isSubmitting
								}
								onClick={() => void handleSubmitAnswer()}
								className="w-full bg-brand text-brand-foreground hover:bg-brand-hover"
							>
								{isSubmitting ? (
									<Loader2
										className="mr-2 h-4 w-4 animate-spin"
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
					</CardContent>
				</Card>
			)}

			{phase === 'ended' && (
				<Card className="border-border-default bg-surface">
					<CardHeader className="text-center">
						<Trophy className="mx-auto mb-2 h-10 w-10 text-warning" aria-hidden="true" />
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
