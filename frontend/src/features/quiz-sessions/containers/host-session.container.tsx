import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { APP_ROUTES } from '@/config/app-routes';
import { parseEntityId } from '@/lib/entity-id';
import { getApiErrorMessage } from '@/shared/api/api-error';
import { BarChart3 } from '@/shared/icons';
import { notify } from '@/shared/notify';
import { Button } from '@/shared/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/shared/ui/card';
import { ConfirmDialog } from '@/shared/ui/confirm-dialog';
import { LoadError } from '@/shared/ui/load-error';
import { PageHeader } from '@/shared/ui/page-header';
import { PageLoader } from '@/shared/ui/page-loader';
import { quizSessionsApi } from '../api/quiz-sessions.api';
import { QUIZ_SESSIONS_MESSAGES } from '../configurations/messages.const';
import { useHostSession } from '../hooks/use-host-session';
import { useQuestionCountdown } from '../hooks/use-question-countdown';
import { HostJoinCardView } from '../views/host-join-card.view';
import { HostLobbyActionsView } from '../views/host-lobby-actions.view';
import { HostParticipantsView } from '../views/host-participants.view';
import { HostQuestionCardView } from '../views/host-question-card.view';

const M = QUIZ_SESSIONS_MESSAGES.host;
const COPIED_MESSAGE_MS = 2000;

export function HostSessionContainer() {
	const sessionId = parseEntityId(useParams<{ sessionId: string }>().sessionId);
	const navigate = useNavigate();
	const host = useHostSession(sessionId);
	const remainingSeconds = useQuestionCountdown(host.currentQuestion);

	const [endAction, setEndAction] = useState<'finish' | 'end' | null>(null);
	const [endError, setEndError] = useState<string>();
	const [isActionBusy, setIsActionBusy] = useState(false);
	const [copied, setCopied] = useState('');
	useEffect(() => {
		if (!copied) return;
		const timer = window.setTimeout(() => setCopied(''), COPIED_MESSAGE_MS);
		return () => window.clearTimeout(timer);
	}, [copied]);

	if (host.isLoading) {
		return <PageLoader />;
	}

	const { session, phase, participants, currentQuestion, currentQuestionIndex, totalQuestions } =
		host;
	if (host.error || !session) {
		return (
			<div className="page-data">
				<LoadError mode="page" message={host.error ?? undefined} onRetry={host.retry} />
			</div>
		);
	}

	const joinUrl = `${window.location.origin}${APP_ROUTES.joinSession(session.joinCode)}`;
	const canStart = participants.length > 0;
	const isLastQuestion = totalQuestions > 0 && currentQuestionIndex >= totalQuestions - 1;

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
			await host.refreshDetails();
		} catch (err) {
			const latest = await host.refreshDetails();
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
					tone={endAction === 'finish' ? 'default' : 'danger'}
					title={endAction === 'finish' ? M.finishTitle : M.endTitle}
					message={endAction === 'finish' ? M.finishMessage : M.endMessage}
					confirmText={
						endAction === 'finish' ? M.finishSessionButton : M.endEarlyButton
					}
					errorMessage={endError}
					onOpenChange={(open) => {
						if (!open) {
							setEndAction(null);
							setEndError(undefined);
						}
					}}
					onConfirm={() =>
						runHostAction(
							() =>
								endAction === 'finish'
									? quizSessionsApi.advanceQuestion(session.id)
									: quizSessionsApi.end(session.id),
							setEndError,
						)
					}
				/>
			)}
			<div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
				<div className="min-w-0 sm:flex-1">
					<PageHeader title={M.title} subtitle={session.quizTitle} />
					{!host.isLive && phase !== 'ended' && (
						<p role="status" className="mt-1 text-xs text-text-muted">
							{M.liveUnavailable}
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
									else
										void runHostAction(() =>
											quizSessionsApi.advanceQuestion(session.id),
										);
								}}
								className="bg-brand text-brand-foreground hover:bg-brand-hover"
							>
								{isLastQuestion ? M.finishSessionButton : M.nextQuestionButton}
							</Button>
							{!isLastQuestion && (
								<Button
									type="button"
									variant="destructive"
									disabled={isActionBusy}
									onClick={() => setEndAction('end')}
								>
									{M.endEarlyButton}
								</Button>
							)}
						</>
					)}

					{phase === 'ended' && (
						<>
							<Button asChild variant="outline">
								<Link to={APP_ROUTES.sessionReport(session.id)}>
									<BarChart3 className="mr-1.5 h-4 w-4" aria-hidden="true" />
									{M.viewReportButton}
								</Link>
							</Button>
							<Button
								type="button"
								disabled={isActionBusy}
								onClick={() => void handleCloseAndLeave()}
								className="bg-brand text-brand-foreground hover:bg-brand-hover"
							>
								{M.closeAndLeaveButton}
							</Button>
						</>
					)}
				</div>
			</div>

			<div className="grid flex-1 items-start gap-6 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
				{phase !== 'ended' && (
					<HostJoinCardView
						joinCode={session.joinCode}
						joinUrl={joinUrl}
						copiedMessage={copied}
						onCopyCode={() => void copy(session.joinCode, M.codeCopiedToast)}
						onCopyLink={() => void copy(joinUrl, M.linkCopiedToast)}
					/>
				)}

				<div
					className={phase === 'ended' ? 'space-y-6 md:col-span-2' : 'min-w-0 space-y-6'}
				>
					{phase === 'active' && (currentQuestion || currentQuestionIndex >= 0) && (
						<HostQuestionCardView
							question={currentQuestion}
							questionIndex={currentQuestionIndex}
							totalQuestions={totalQuestions}
							remainingSeconds={remainingSeconds}
							answered={
								host.isLive
									? { count: host.answeredCount, total: participants.length }
									: null
							}
						/>
					)}

					{phase === 'ended' && (
						<Card className="border-border-default bg-surface">
							<CardHeader>
								<CardTitle className="text-lg text-text-primary">
									{M.completedTitle}
								</CardTitle>
							</CardHeader>
							<CardContent>
								<p className="text-sm text-text-secondary">
									{M.completedDescription}
								</p>
							</CardContent>
						</Card>
					)}

					<HostParticipantsView participants={participants} isEnded={phase === 'ended'} />
				</div>
			</div>
			{phase === 'lobby' && (
				<HostLobbyActionsView
					canStart={canStart}
					isBusy={isActionBusy}
					onStart={() => void handleStart()}
				/>
			)}
		</div>
	);
}

export default HostSessionContainer;
