import { PageHeader } from '@/shared/ui/page-header';
import { QuestionContent, QuestionMedia } from '@/shared/ui/question-content';
import { useCallback, useEffect, useRef, useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { APP_ROUTES } from '@/config/app-routes';
import { parseEntityId } from '@/lib/entity-id';
import { ConfirmDialog } from '@/shared/ui/confirm-dialog';
import { ApiError, getApiErrorMessage } from '@/shared/api/api-error';
import { quizzesApi } from '@/features/quizzes';
import { MessageContentType, WebSocketAction } from '@/shared/api/realtime/realtime-codes';
import { realtimeClient } from '@/shared/api/realtime/realtime-client';
import { useRealtime } from '@/shared/api/realtime/use-realtime';
import { useSession } from '@/shared/auth/use-session';
import { BarChart3, Copy, Play, QrCode, Users } from '@/shared/icons';
import { notify } from '@/shared/notify';
import { Badge } from '@/shared/ui/badge';
import { Button } from '@/shared/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/shared/ui/card';
import { LoadError } from '@/shared/ui/load-error';
import { PageLoader } from '@/shared/ui/page-loader';
import { quizSessionsApi } from '../api/quiz-sessions.api';
import { QUIZ_SESSIONS_MESSAGES } from '../configurations/messages.const';
import type {
	LiveQuestionResponse,
	QuizSessionDetailsResponse,
	QuizSessionParticipantJoinedMessage,
	QuizSessionScoreUpdatedMessage,
} from '../models/response/quiz-session.response';
import { useQuestionCountdown } from '../hooks/use-question-countdown';
import { QuestionCountdownView } from '../views/question-countdown.view';

type HostPhase = 'lobby' | 'active' | 'ended';

const FALLBACK_REFRESH_MS = 5000;

function phaseFromStatus(status: string): HostPhase {
	if (status === 'Active') return 'active';
	if (status === 'Completed') return 'ended';
	return 'lobby';
}

function toParticipants(
	details: QuizSessionDetailsResponse,
): QuizSessionParticipantJoinedMessage[] {
	return details.participants.map((p) => ({
		participantId: p.participantId,
		userId: p.userId,
		username: p.username ?? 'Guest',
		score: p.score,
		isActive: true,
		isGuest: p.isGuest,
		joinedAt: p.joinedAt,
	}));
}

export function HostSessionContainer() {
	const { sessionId: rawSessionId } = useParams<{ sessionId: string }>();
	const sessionId = parseEntityId(rawSessionId);
	const navigate = useNavigate();
	const { token } = useSession();

	const [session, setSession] = useState<QuizSessionDetailsResponse | null>(null);
	const [participants, setParticipants] = useState<QuizSessionParticipantJoinedMessage[]>([]);
	const [phase, setPhase] = useState<HostPhase>('lobby');
	const [currentQuestion, setCurrentQuestion] = useState<LiveQuestionResponse | null>(null);
	const [currentQuestionIndex, setCurrentQuestionIndex] = useState(-1);
	const [totalQuestions, setTotalQuestions] = useState(0);
	const [isLoading, setIsLoading] = useState(true);
	const [endAction, setEndAction] = useState<'finish' | 'end' | null>(null);
	const [endError, setEndError] = useState<string>();
	const [error, setError] = useState<string | null>(null);
	const [isActionBusy, setIsActionBusy] = useState(false);
	const [copied, setCopied] = useState('');
	useEffect(() => {
		if (!copied) return;
		const timer = window.setTimeout(() => setCopied(''), 2000);
		return () => window.clearTimeout(timer);
	}, [copied]);
	const [isLive, setIsLive] = useState(false);
	// Participants who answered the open question, from score pushes; resets per question.
	const [answeredIds, setAnsweredIds] = useState<ReadonlySet<number>>(() => new Set());
	const remainingSeconds = useQuestionCountdown(currentQuestion);
	const initializedRef = useRef(false);

	const applyDetails = useCallback((details: QuizSessionDetailsResponse) => {
		setSession(details);
		setParticipants(toParticipants(details));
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
				return;
			}
			// The persistent polling notice already explains the connection failure.
		}
	}, [sessionId, token]);

	const initSession = useCallback(async () => {
		if (!token) return;
		if (!sessionId) {
			setError(QUIZ_SESSIONS_MESSAGES.host.sessionNotFound);
			setIsLoading(false);
			return;
		}
		setIsLoading(true);
		setError(null);
		try {
			const details = await quizSessionsApi.getById(sessionId);
			applyDetails(details);
			const quiz = await quizzesApi.getById(details.quizId);
			setTotalQuestions(quiz.questions.length);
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
		void initSession();
	}, [initSession]);

	// Without realtime (hub down or an API that predates host subscriptions) keep the lobby and phase current.
	useEffect(() => {
		if (isLive || !session || phase === 'ended') return;
		const timer = window.setInterval(() => void refreshDetails(), FALLBACK_REFRESH_MS);
		return () => window.clearInterval(timer);
	}, [isLive, phase, refreshDetails, session]);

	useRealtime<unknown>(
		WebSocketAction.QuizSession,
		[
			MessageContentType.QuizSessionParticipantJoined,
			MessageContentType.QuizSessionParticipantLeft,
			MessageContentType.QuizSessionStarted,
			MessageContentType.QuizSessionQuestionStarted,
			MessageContentType.QuizSessionScoreUpdated,
			MessageContentType.QuizSessionCompleted,
			MessageContentType.QuizSessionEnded,
		],
		(payload, envelope) => {
			switch (envelope.data.messageContentType) {
				case MessageContentType.QuizSessionParticipantJoined: {
					const p = payload as QuizSessionParticipantJoinedMessage;
					setParticipants((prev) => {
						return [
							p,
							...prev.filter((item) => item.participantId !== p.participantId),
						];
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
					setPhase((prev) => (prev === 'ended' ? prev : 'active'));
					break;
				case MessageContentType.QuizSessionQuestionStarted: {
					const question = payload as LiveQuestionResponse;
					setCurrentQuestion(question);
					setCurrentQuestionIndex(question.questionIndex);
					setAnsweredIds(new Set());
					setPhase('active');
					break;
				}
				case MessageContentType.QuizSessionScoreUpdated: {
					const update = payload as QuizSessionScoreUpdatedMessage;
					setAnsweredIds((prev) => new Set(prev).add(update.participantId));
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
				case MessageContentType.QuizSessionEnded:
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

	if (isLoading) {
		return <PageLoader />;
	}

	if (error || !session) {
		return (
			<div className="page-data">
				<LoadError
					mode="page"
					message={error ?? undefined}
					onRetry={() => {
						initializedRef.current = false;
						void initSession();
					}}
				/>
			</div>
		);
	}

	const joinUrl = `${window.location.origin}${APP_ROUTES.joinSession(session.joinCode)}`;

	// Shown without the scheme so it reads well on a projector.
	const joinUrlLabel = joinUrl.replace(/^https?:\/\//, '');

	const copy = async (text: string, message: string) => {
		try {
			await navigator.clipboard.writeText(text);
			setCopied(message);
		} catch (error) {
			notify.error(error);
		}
	};
	// A control request can lose a race with the session finishing (last question, cleanup job).
	// Reload the session first, so a finished session shows its results instead of an error.
	const runHostAction = async (
		action: () => Promise<void>,
		onFailure?: (message: string) => void,
	) => {
		setIsActionBusy(true);
		try {
			await action();
			await refreshDetails();
		} catch (err) {
			const latest = await refreshDetails();
			if (latest?.status !== 'Completed') {
				if (onFailure) {
					onFailure(getApiErrorMessage(err));
					throw err;
				}
				notify.error(err);
			}
		} finally {
			setIsActionBusy(false);
		}
	};

	// Starting only moves the session out of the lobby; open the first question in the same click
	// so players are not left on "Get ready" until the host finds Next Question.
	const handleStart = () =>
		runHostAction(async () => {
			await quizSessionsApi.start(session.id);
			await quizSessionsApi.advanceQuestion(session.id);
		});
	const canStart = participants.length > 0;
	const isLastQuestion = totalQuestions > 0 && currentQuestionIndex >= totalQuestions - 1;

	const handleCloseAndLeave = async () => {
		setIsActionBusy(true);
		try {
			await quizSessionsApi.close(session.id);
			navigate(`${APP_ROUTES.library}?tab=sessions`);
		} catch (err) {
			notify.error(err);
		} finally {
			setIsActionBusy(false);
		}
	};

	return (
		<div className="page-data flex min-h-[calc(100dvh-3.5rem)] flex-col gap-5 p-4 sm:p-6">
			{phase === 'active' && endAction && (
				<ConfirmDialog
					open
					tone="danger"
					title={QUIZ_SESSIONS_MESSAGES.host.endTitle}
					message={QUIZ_SESSIONS_MESSAGES.host.endMessage}
					confirmText={
						endAction === 'finish'
							? QUIZ_SESSIONS_MESSAGES.host.finishSessionButton
							: QUIZ_SESSIONS_MESSAGES.host.endSessionButton
					}
					errorMessage={endError}
					onOpenChange={(open) => {
						if (!open) {
							setEndAction(null);
							setEndError(undefined);
						}
					}}
					onConfirm={() => runHostAction(
						() => endAction === 'finish'
							? quizSessionsApi.advanceQuestion(session.id)
							: quizSessionsApi.end(session.id),
						setEndError,
					)}
				/>
			)}
			<div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
				<div className="min-w-0 sm:flex-1">
					<PageHeader
						title={QUIZ_SESSIONS_MESSAGES.host.title}
						subtitle={session.quizTitle}
					/>
					{!isLive && phase !== 'ended' && (
						<p role="status" className="mt-1 text-xs text-text-muted">
							{QUIZ_SESSIONS_MESSAGES.host.liveUnavailable}
						</p>
					)}
				</div>

				<div className="flex flex-wrap items-center gap-2">
					{phase === 'active' && (
						<>
							<Button
								type="button"
								disabled={isActionBusy}
								onClick={() => {
									if (isLastQuestion) setEndAction('finish');
									else void runHostAction(() => quizSessionsApi.advanceQuestion(session.id));
								}}
								className="bg-brand text-brand-foreground hover:bg-brand-hover"
							>
								{isLastQuestion
									? QUIZ_SESSIONS_MESSAGES.host.finishSessionButton
									: QUIZ_SESSIONS_MESSAGES.host.nextQuestionButton}
							</Button>
							<Button
								type="button"
								variant="destructive"
								disabled={isActionBusy}
								onClick={() => setEndAction('end')}
							>
								{QUIZ_SESSIONS_MESSAGES.host.endSessionButton}
							</Button>
						</>
					)}

					{phase === 'ended' && (
						<>
							<Button asChild variant="outline">
								<Link to={APP_ROUTES.sessionReport(session.id)}>
									<BarChart3 className="mr-1.5 h-4 w-4" aria-hidden="true" />
									{QUIZ_SESSIONS_MESSAGES.host.viewReportButton}
								</Link>
							</Button>
							<Button
								type="button"
								disabled={isActionBusy}
								onClick={() => void handleCloseAndLeave()}
								className="bg-brand text-brand-foreground hover:bg-brand-hover"
							>
								{QUIZ_SESSIONS_MESSAGES.host.closeAndLeaveButton}
							</Button>
						</>
					)}
				</div>
			</div>

			<div className="grid flex-1 items-start gap-6 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
				{phase !== 'ended' && (
					<Card className="min-w-0 border-border-default bg-surface bg-notebook-grid">
						<CardHeader className="text-center">
							<CardTitle className="flex items-center justify-center gap-2 text-base text-text-primary">
								<QrCode className="h-4 w-4 text-brand" aria-hidden="true" />
								{QUIZ_SESSIONS_MESSAGES.host.scanToJoin}
							</CardTitle>
						</CardHeader>
						<CardContent className="flex flex-col items-center gap-4">
							<div className="max-w-full rounded-lg border border-border-subtle bg-qr-paper p-3">
								<QRCodeSVG
									value={joinUrl}
									size={180}
									aria-hidden="true"
									className="h-auto max-w-full"
								/>
							</div>
							<div className="@container w-full text-center">
								<div className="text-xs text-text-muted">
									{QUIZ_SESSIONS_MESSAGES.host.joinCodeLabel}
								</div>
								<div
									role="img"
									aria-label={session.joinCode.split('').join(' ')}
									className="font-mono text-[clamp(1.5rem,26cqi,6rem)] leading-tight font-bold tracking-tight text-brand-default"
								>
									{session.joinCode}
								</div>
								<div className="mt-2 text-xs text-text-muted">
									{QUIZ_SESSIONS_MESSAGES.host.joinLinkLabel}
								</div>
								<div className="break-all text-sm font-medium text-text-primary">
									{joinUrlLabel}
								</div>
							</div>
							<span className="sr-only" role="status">
								{copied}
							</span>
							<div className="flex flex-wrap justify-center gap-2">
								<Button
									type="button"
									variant="outline"
									size="sm"
									className="min-h-11"
									onClick={() =>
										void copy(
											session.joinCode,
											QUIZ_SESSIONS_MESSAGES.host.codeCopiedToast,
										)
									}
								>
									<Copy className="mr-1.5 h-3.5 w-3.5" aria-hidden="true" />
									{copied === QUIZ_SESSIONS_MESSAGES.host.codeCopiedToast
										? copied
										: QUIZ_SESSIONS_MESSAGES.host.copyCodeButton}
								</Button>
								<Button
									type="button"
									variant="outline"
									size="sm"
									className="min-h-11"
									onClick={() =>
										void copy(
											joinUrl,
											QUIZ_SESSIONS_MESSAGES.host.linkCopiedToast,
										)
									}
								>
									<Copy className="mr-1.5 h-3.5 w-3.5" aria-hidden="true" />
									{copied === QUIZ_SESSIONS_MESSAGES.host.linkCopiedToast
										? copied
										: QUIZ_SESSIONS_MESSAGES.host.copyLinkButton}
								</Button>
							</div>
						</CardContent>
					</Card>
				)}

				<div
					className={phase === 'ended' ? 'space-y-6 md:col-span-2' : 'min-w-0 space-y-6'}
				>
					{phase === 'active' && !currentQuestion && currentQuestionIndex >= 0 && (
						<Card className="border-border-default bg-surface">
							<CardHeader>
								<Badge variant="outline" className="w-fit">
									{QUIZ_SESSIONS_MESSAGES.host.questionProgress(
										currentQuestionIndex,
										totalQuestions || 1,
									)}
								</Badge>
							</CardHeader>
						</Card>
					)}

					{phase === 'active' && currentQuestion && (
						<Card className="border-border-default bg-surface">
							<CardHeader>
								<Badge variant="outline" className="w-fit">
									{QUIZ_SESSIONS_MESSAGES.host.questionProgress(
										currentQuestion.questionIndex,
										totalQuestions || 1,
									)}
								</Badge>
								<div
									role="heading"
									aria-level={3}
									className="min-w-0 text-lg font-semibold text-text-primary"
								>
									<QuestionContent question={currentQuestion} />
								</div>
								<QuestionMedia question={currentQuestion} />
							</CardHeader>
							<CardContent className="space-y-3">
								{remainingSeconds !== null && (
									<QuestionCountdownView
										remainingSeconds={remainingSeconds}
										timeLimitSeconds={currentQuestion.timeLimitSeconds}
									/>
								)}
								{isLive && (
									<p
										className="text-sm font-medium text-text-primary"
										aria-live="polite"
									>
										{QUIZ_SESSIONS_MESSAGES.host.answeredCount(
											answeredIds.size,
											participants.length,
										)}
									</p>
								)}
							</CardContent>
						</Card>
					)}

					{phase === 'ended' && (
						<Card className="border-border-default bg-surface">
							<CardHeader>
								<CardTitle className="text-lg text-text-primary">
									{QUIZ_SESSIONS_MESSAGES.host.completedTitle}
								</CardTitle>
							</CardHeader>
							<CardContent>
								<p className="text-sm text-text-secondary">
									{QUIZ_SESSIONS_MESSAGES.host.completedDescription}
								</p>
							</CardContent>
						</Card>
					)}

					<Card className="border-border-default bg-surface">
						<CardHeader>
							<CardTitle
								aria-live="polite"
								aria-atomic="true"
								className="flex items-center gap-2 text-lg text-text-primary"
							>
								<Users className="h-4 w-4 text-brand" aria-hidden="true" />
								{QUIZ_SESSIONS_MESSAGES.host.participantsTitle(participants.length)}
							</CardTitle>
						</CardHeader>
						<CardContent>
							{participants.length === 0 ? (
								<p className="text-sm text-text-muted">
									{QUIZ_SESSIONS_MESSAGES.host.noParticipantsYet}
								</p>
							) : (
								<div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
									{participants.map((p) => (
										<div
											key={p.participantId}
											className="flex items-center justify-between rounded-md border border-border-subtle px-3 py-2 text-sm"
										>
											<span className="truncate font-medium text-text-primary">
												{p.username}
											</span>
											<Badge variant="secondary">
												{QUIZ_SESSIONS_MESSAGES.host.scoreLabel(p.score)}
											</Badge>
										</div>
									))}
								</div>
							)}
						</CardContent>
					</Card>
				</div>
			</div>
			{phase === 'lobby' && (
				<div className="host-lobby-actions min-h-16 [@media(min-height:32rem)]:sticky bottom-0 z-10 flex flex-wrap items-center justify-end gap-3 border-t border-border-default bg-surface p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
					<>
						{!canStart && (
							<p
								id="host-start-hint"
								className="w-full text-center font-medium text-text-primary sm:w-auto"
							>
								{QUIZ_SESSIONS_MESSAGES.host.startNeedsParticipants}
							</p>
						)}
						<Button
							type="button"
							disabled={isActionBusy || !canStart}
							aria-describedby={canStart ? undefined : 'host-start-hint'}
							onClick={() => void handleStart()}
							className="min-h-12 w-full sm:w-auto sm:min-w-44"
						>
							<Play className="mr-1.5 h-4 w-4" aria-hidden="true" />
							{QUIZ_SESSIONS_MESSAGES.host.startSessionButton}
						</Button>
					</>
				</div>
			)}
		</div>
	);
}

export default HostSessionContainer;
