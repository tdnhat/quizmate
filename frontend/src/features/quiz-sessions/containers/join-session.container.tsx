import { localize } from '@/lib/language';
import { SessionStatus } from '../views/session-status.view';
import { type FormEvent, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { APP_ROUTES } from '@/config/app-routes';
import { getApiErrorMessage, isApiError } from '@/shared/api/api-error';
import { saveGuestSession } from '@/shared/auth/guest-token-storage';
import { useSession } from '@/shared/auth/use-session';
import { Loader2 } from '@/shared/icons';
import { notify } from '@/shared/notify';
import { Button } from '@/shared/ui/button';
import { Card, CardContent, CardDescription, CardHeader } from '@/shared/ui/card';
import { Input } from '@/shared/ui/input';
import { JoinCodeForm } from '@/shared/ui/join-code-form';
import { Label } from '@/shared/ui/label';
import { LoadError } from '@/shared/ui/load-error';
import { PageLoader } from '@/shared/ui/page-loader';
import { QUIZ_SESSIONS_MESSAGES } from '../configurations/messages.const';
import { useCreateGuestTokenMutation, useSessionByJoinCode } from '../hooks/quiz-sessions.queries';

const MAX_GUEST_NAME_LENGTH = 50;

export function JoinSessionContainer() {
	const { joinCode = '' } = useParams<{ joinCode: string }>();
	const navigate = useNavigate();
	const { isAuthenticated } = useSession();

	const [displayName, setDisplayName] = useState('');
	const [guestError, setGuestError] = useState<string | null>(null);

	const sessionQuery = useSessionByJoinCode(joinCode);
	const guestTokenMutation = useCreateGuestTokenMutation();

	if (sessionQuery.isLoading) {
		return <PageLoader />;
	}

	const session = sessionQuery.data;
	const error = sessionQuery.error;
	const isWrongCode = isApiError(error) && (error.status === 404 || error.status === 400);
	if (isWrongCode) {
		// 404: no session with this code; 400: the session no longer takes players.
		const isClosed = error.status === 400;
		return (
			<div className="flex min-h-[calc(100dvh-3.5rem)] items-center justify-center p-4">
				<Card className="w-full max-w-md border-border-default bg-surface">
					<CardHeader>
						<h1 className="text-2xl font-bold text-text-primary">
							{isClosed
								? QUIZ_SESSIONS_MESSAGES.join.notJoinableTitle
								: QUIZ_SESSIONS_MESSAGES.join.notFoundTitle}
						</h1>
						<CardDescription>
							{isClosed
								? QUIZ_SESSIONS_MESSAGES.join.closedHint
								: QUIZ_SESSIONS_MESSAGES.join.wrongCodeMessage(joinCode)}
						</CardDescription>
					</CardHeader>
					<CardContent className="space-y-4">
						<div className="space-y-1.5">
							<p className="text-sm font-medium text-text-primary">
								{QUIZ_SESSIONS_MESSAGES.join.tryAnotherCode}
							</p>
							<JoinCodeForm
								inputClassName="h-10 font-mono tracking-widest"
								onJoin={(code) => navigate(APP_ROUTES.joinSession(code))}
							/>
						</div>
						<Button asChild variant="secondary" size="sm">
							<Link to={isAuthenticated ? APP_ROUTES.home : APP_ROUTES.landing}>
								{QUIZ_SESSIONS_MESSAGES.join.goHome}
							</Link>
						</Button>
					</CardContent>
				</Card>
			</div>
		);
	}

	if (sessionQuery.isError || !session) {
		return (
			<div className="flex min-h-[calc(100dvh-3.5rem)] items-center justify-center p-4">
				<LoadError
					mode="page"
					title={QUIZ_SESSIONS_MESSAGES.join.loadErrorTitle}
					message={getApiErrorMessage(error)}
					onRetry={() => void sessionQuery.refetch()}
				/>
			</div>
		);
	}

	const isCompleted = session.status === 'Completed';
	const trimmedName = displayName.trim();
	const formattedJoinCode = joinCode.replace(/^(.{3})(.{3})$/, '$1 $2');

	const handleJoinSubmit = async (event: FormEvent<HTMLFormElement>) => {
		event.preventDefault();
		if (isCompleted) return;

		if (isAuthenticated) {
			navigate(APP_ROUTES.participateSession(session.id), {
				state: { joinCode },
			});
			return;
		}

		if (!trimmedName) {
			setGuestError(QUIZ_SESSIONS_MESSAGES.join.guestNameRequired);
			return;
		}

		setGuestError(null);
		try {
			const res = await guestTokenMutation.mutateAsync({
				sessionId: session.id,
				request: { joinCode, displayName: trimmedName },
			});
			saveGuestSession({
				sessionId: res.sessionId,
				joinCode,
				guestId: res.guestId,
				displayName: res.displayName,
				token: res.token,
				expiresAt: res.expiresAt,
			});
			navigate(APP_ROUTES.participateSession(res.sessionId), {
				state: { joinCode },
			});
		} catch (error) {
			notify.error(error);
		}
	};

	const handleSignIn = () => {
		const returnUrl = encodeURIComponent(APP_ROUTES.joinSession(joinCode));
		navigate(`${APP_ROUTES.login}?returnUrl=${returnUrl}`);
	};

	return (
		<div className="flex min-h-[calc(100dvh-3.5rem)] items-center justify-center p-4">
			<Card className="w-full max-w-lg gap-4 overflow-hidden rounded-(--radius-hero) border-border-subtle bg-surface">
				<CardHeader className="gap-3 text-center">
					<span className="mx-auto w-fit rounded-pill bg-brand-subtle px-3 py-1 text-xs font-semibold text-brand-on-subtle">
						{localize('Live quiz room', 'Phòng thi trực tiếp')}
					</span>
					<span
						aria-hidden="true"
						className="mx-auto grid lg:hidden size-11 place-items-center rounded-control bg-brand-strong text-xl font-bold text-white"
					>
						Q
					</span>
					<h1 className="text-2xl font-bold text-text-primary">
						<span className="lg:hidden">
							{localize('Join Live', 'Vào phòng thi Live')}
						</span>
						<span className="max-lg:hidden">{QUIZ_SESSIONS_MESSAGES.join.title}</span>
					</h1>
					<CardDescription className="hidden lg:block text-text-secondary">
						{session.quizTitle}
					</CardDescription>
					<div
						role="img"
						aria-label={joinCode.split('').join(' ')}
						className="w-full rounded-control border border-brand-border bg-brand-subtle/40 px-5 py-3 font-mono text-2xl font-bold tracking-widest text-brand-strong"
					>
						{formattedJoinCode}
					</div>
				</CardHeader>

				<CardContent className="space-y-3">
					<div className="flex flex-wrap items-center justify-between gap-2 text-xs max-lg:sr-only">
						{session.hostName && (
							<span className="text-text-secondary">
								{QUIZ_SESSIONS_MESSAGES.join.hostLabel(session.hostName)}
							</span>
						)}
						<SessionStatus status={session.status} />
					</div>

					{isCompleted ? (
						<p className="text-center text-sm text-danger">
							{QUIZ_SESSIONS_MESSAGES.join.sessionEndedMessage}
						</p>
					) : (
						<form onSubmit={(e) => void handleJoinSubmit(e)} className="space-y-4">
							{!isAuthenticated && (
								<div className="space-y-1.5">
									<Label htmlFor="guest-display-name">
										{QUIZ_SESSIONS_MESSAGES.join.displayNameLabel}
									</Label>
									<Input
										id="guest-display-name"
										value={displayName}
										onChange={(e) => {
											setDisplayName(e.target.value);
											if (guestError) setGuestError(null);
										}}
										maxLength={MAX_GUEST_NAME_LENGTH}
										placeholder={
											QUIZ_SESSIONS_MESSAGES.join.displayNamePlaceholder
										}
										disabled={guestTokenMutation.isPending}
									/>
									{guestError && (
										<p className="text-xs font-medium text-danger">
											{guestError}
										</p>
									)}
								</div>
							)}

							<Button
								type="submit"
								disabled={
									guestTokenMutation.isPending ||
									(!isAuthenticated && !trimmedName)
								}
								className="w-full bg-brand text-brand-foreground hover:bg-brand-hover"
							>
								{guestTokenMutation.isPending && (
									<Loader2
										className="mr-2 h-4 w-4 animate-spin"
										aria-hidden="true"
									/>
								)}
								{guestTokenMutation.isPending
									? QUIZ_SESSIONS_MESSAGES.join.joiningButton
									: isAuthenticated
										? QUIZ_SESSIONS_MESSAGES.join.joinButton
										: QUIZ_SESSIONS_MESSAGES.join.joinGuestButton}
							</Button>

							{!isAuthenticated && (
								<Button
									type="button"
									variant="secondary"
									onClick={handleSignIn}
									className="w-full text-sm text-text-secondary"
								>
									{QUIZ_SESSIONS_MESSAGES.join.signInToSave}
								</Button>
							)}
						</form>
					)}
				</CardContent>
			</Card>
		</div>
	);
}

export default JoinSessionContainer;
