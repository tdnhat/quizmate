import { localize } from '@/lib/language';
import { Navigate, useLocation, useParams } from 'react-router-dom';
import { APP_ROUTES } from '@/config/app-routes';
import { parseEntityId } from '@/lib/entity-id';
import { getGuestSession } from '@/shared/auth/guest-token-storage';
import { useSession } from '@/shared/auth/use-session';
import { Radio, Users } from '@/shared/icons';
import { Badge } from '@/shared/ui/badge';
import { Card, CardContent } from '@/shared/ui/card';
import { LoadError } from '@/shared/ui/load-error';
import { PageLoader } from '@/shared/ui/page-loader';
import { QUIZ_SESSIONS_MESSAGES } from '../configurations/messages.const';
import { useParticipateSession } from '../hooks/use-participate-session';
import { LiveFinalStandingsView } from '../views/live-final-standings.view';
import { ParticipateQuestionCardView } from '../views/participate-question-card.view';

const M = QUIZ_SESSIONS_MESSAGES.participate;

export function ParticipateSessionContainer() {
	const location = useLocation();
	const sessionId = parseEntityId(useParams<'sessionId'>().sessionId);
	const { user, isAuthenticated, isLoading: isAuthLoading, token: userToken } = useSession();

	const guestSession =
		!isAuthenticated && sessionId !== undefined ? getGuestSession(sessionId) : null;
	const isGuestMode = !isAuthenticated && Boolean(guestSession);
	const joinCode: string | undefined =
		(location.state as { joinCode?: string } | null)?.joinCode ?? guestSession?.joinCode;

	const live = useParticipateSession({
		sessionId,
		token: isAuthenticated ? userToken : guestSession?.token,
		joinCode,
		guestSessionId: isGuestMode ? sessionId : undefined,
		enabled: !isAuthLoading,
	});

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

	const { phase, currentQuestion } = live;
	const displayPlayerName =
		live.playerName || guestSession?.displayName || user?.displayName || undefined;
	const score =
		live.finalResults?.find((entry) => !entry.isGuest && entry.userId === user?.id)?.score ??
		live.score;

	if (live.isJoining && phase !== 'ended') {
		return <PageLoader />;
	}

	if (live.joinError && phase !== 'ended') {
		return (
			<div className="flex min-h-[calc(100dvh-3.5rem)] items-center justify-center p-4">
				<LoadError
					mode="page"
					title={M.connectionErrorTitle}
					message={live.joinError}
					onRetry={() => void live.retry()}
				/>
			</div>
		);
	}

	return (
		<div className="mx-auto flex min-h-[calc(100dvh-3.5rem)] w-full max-w-4xl flex-col gap-3 sm:gap-5 justify-start p-4">
			<div
				className={
					(phase === 'question' ? 'max-lg:sr-only ' : '') +
					'flex flex-wrap items-center justify-between gap-2 border-b border-border-default bg-surface px-4 py-3'
				}
			>
				{score !== undefined && <Badge variant="secondary">{M.yourScore(score)}</Badge>}
				<span
					aria-live="polite"
					aria-atomic="true"
					className="flex items-center gap-1.5 text-sm text-text-secondary"
				>
					<Users className="h-4 w-4" aria-hidden="true" />
					{M.participantsCount(live.participantCount)}
				</span>
			</div>

			{live.offline && phase !== 'ended' && (
				<p
					role="status"
					className="rounded-control bg-warning-subtle p-3 text-sm font-medium text-warning-foreground"
				>
					{M.offline}
				</p>
			)}
			{phase === 'waiting' && (
				<Card className="rounded-(--radius-hero) border border-border-subtle bg-surface-default p-8 text-center">
					<CardContent className="flex flex-col items-center gap-4 p-0">
						<div className="grid size-14 place-items-center rounded-pill bg-brand-subtle text-brand-default">
							<Radio className="size-7" aria-hidden="true" />
						</div>
						<div className="space-y-1">
							<h1
								aria-live="polite"
								className="font-display type-h2 text-text-primary"
							>
								{M.waitingTitle}
							</h1>
							{displayPlayerName && (
								<p className="text-sm text-text-secondary">{displayPlayerName}</p>
							)}
						</div>
						<span className="inline-flex items-center gap-2 rounded-pill bg-success-subtle px-4 py-1.5 text-sm font-medium text-success-foreground">
							<span
								aria-hidden="true"
								className="size-2 rounded-pill bg-success motion-safe:animate-pulse"
							/>
							{localize(
								'Waiting for the host to press Start...',
								'Đang chờ chủ phòng bấm Bắt đầu...',
							)}
						</span>
					</CardContent>
				</Card>
			)}

			{phase === 'between' && (
				<Card className="border-brand-border bg-brand-subtle text-center">
					<CardContent className="space-y-3 p-8">
						<h1 aria-live="polite" className="text-2xl font-bold text-text-primary">
							{M.betweenQuestionsTitle}
						</h1>
					</CardContent>
				</Card>
			)}

			{phase === 'question' && currentQuestion && (
				<ParticipateQuestionCardView
					rank={live.rank}
					playerName={live.playerName}
					questionCount={live.questionCount}
					question={currentQuestion}
					remainingSeconds={live.remainingSeconds}
					isTimeUp={live.isTimeUp}
					answer={live.answer}
					onAnswerChange={live.setAnswer}
					hasSubmitted={live.hasSubmitted}
					isSubmitting={live.isSubmitting}
					feedback={live.feedback}
					answerKey={live.answerKey}
					onSubmit={(answer) => void live.submitAnswer(answer)}
				/>
			)}

			{phase === 'ended' && <LiveFinalStandingsView results={live.finalResults} />}
		</div>
	);
}

export default ParticipateSessionContainer;
