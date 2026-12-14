import { Suspense, useEffect, useRef, useState } from 'react';
import { Navigate, useNavigate, useParams } from 'react-router-dom';
import { APP_ROUTES as R } from '@/config/app-routes';
import { parseEntityId } from '@/lib/entity-id';
import { getApiErrorMessage } from '@/shared/api/api-error';
import { AlertCircle, ArrowRight } from '@/shared/icons';
import { Alert, AlertDescription, AlertTitle } from '@/shared/ui/alert';
import { Button } from '@/shared/ui/button';
import { ConfirmDialog } from '@/shared/ui/confirm-dialog';
import { LoadError } from '@/shared/ui/load-error';
import { PageLoader } from '@/shared/ui/page-loader';
import { ARCADE_MESSAGES as M } from '../configurations/messages.const';
import {
	useArcadeSession,
	useArcadeTopic,
	useCheckArcade,
	useFinishArcade,
	useRetryArcade,
} from '../hooks/arcade.queries';
import { gameNames } from '../models/challenge.model';
import type { ArcadeGame, ArcadeSessionResponse } from '../models/response/arcade.response';
import { sessionState, toChallenge } from '../utils/session-state';
import { readView, writeView } from '../utils/view-store';
import { boardHeading, boards, preloadBoards } from '../views/boards';
import { ChallengeFeedback } from '../views/challenge-feedback.view';
import { SessionHeader } from '../views/session-header.view';

export default function ArcadeSessionContainer() {
	const id = parseEntityId(useParams().sessionId) ?? 0;
	const query = useArcadeSession(id);
	if (!id || query.isError)
		return (
			<LoadError
				mode="page"
				title={M.sessionMissing}
				message={query.error ? getApiErrorMessage(query.error) : undefined}
				onRetry={id ? () => void query.refetch() : undefined}
			/>
		);
	if (!query.data) return <PageLoader />;
	if (query.data.finishedAt) return <Navigate to={R.arcadeSummary(id)} replace />;
	return <Session key={id} run={query.data} />;
}

function Session({ run }: { run: ArcadeSessionResponse }) {
	const navigate = useNavigate();
	const topic = useArcadeTopic(run.topicId);
	const check = useCheckArcade(run.id);
	const retry = useRetryArcade(run.id);
	const finish = useFinishArcade(run.id);
	const [exiting, setExiting] = useState(false);
	// The checked turn stays on screen until the learner moves on, also across a reload.
	const [viewing, setView] = useState(() => readView(run.id));
	const setViewing = (position?: number) => {
		setView(position);
		writeView(run.id, position);
	};
	const heading = useRef<HTMLHeadingElement>(null);
	const feedbackRef = useRef<HTMLDivElement>(null);

	const state = sessionState(run.items);
	const item =
		state.ordered.find((turn) => turn.position === viewing && turn.feedback) ??
		state.pending ??
		state.ordered[state.ordered.length - 1];
	const feedback = item?.feedback;
	const Board = item ? boards[item.game] : undefined;
	const busy = check.isPending || retry.isPending || finish.isPending;

	const games = [...new Set(run.items.map((turn) => turn.game))].join();
	useEffect(() => {
		preloadBoards(games.split(',') as ArcadeGame[]);
	}, [games]);

	useEffect(() => {
		const target = feedback ? feedbackRef.current : heading.current;
		target?.focus({ preventScroll: true });
		if (feedback) target?.scrollIntoView({ block: 'nearest' });
		else window.scrollTo(0, 0);
	}, [item?.position, feedback]);

	if (!item || !Board) return <LoadError mode="page" title={M.sessionMissing} />;

	const label = item.isRetry ? M.round.retry : run.review ? M.round.review : M.round.main;
	const index = state.round.indexOf(item);
	const actionError = retry.error ?? finish.error;

	function submit(answer: number[]) {
		check.mutate(
			{ position: item.position, answer },
			{ onSuccess: (result) => setViewing(result.position) },
		);
	}

	function complete() {
		finish.mutate(undefined, {
			onSuccess: () => {
				writeView(run.id, undefined);
				navigate(R.arcadeSummary(run.id));
			},
		});
	}

	return (
		<div className="page-reading mx-auto max-w-3xl space-y-5 px-4 py-6 md:px-8">
			<SessionHeader
				topic={topic.data?.name}
				turns={state.round.map((turn) => ({
					position: turn.position,
					checked: !!turn.feedback,
				}))}
				current={item.position}
				onExit={() => setExiting(true)}
			/>
			<div className="space-y-2 pt-4">
				<p className="type-small text-text-subtle">
					{label} · {gameNames[item.game]} · {index + 1}/{state.round.length}
				</p>
				<h1 ref={heading} tabIndex={-1} className="type-question max-w-[72ch] outline-none">
					{boardHeading(item)}
				</h1>
			</div>
			<Suspense fallback={<PageLoader />}>
				<Board key={item.position} item={item} busy={check.isPending} onCheck={submit} />
			</Suspense>
			{check.isError && !feedback && (
				<Alert variant="destructive" role="alert">
					<AlertCircle className="size-4" aria-hidden="true" />
					<AlertTitle>{M.checkFailed}</AlertTitle>
					<AlertDescription>{M.checkFailedMessage}</AlertDescription>
				</Alert>
			)}
			{feedback && (
				<ChallengeFeedback
					ref={feedbackRef}
					challenge={toChallenge(item)}
					feedback={feedback}
				>
					{actionError && (
						<p role="alert" className="basis-full text-right text-danger-default">
							{getApiErrorMessage(actionError) || M.actionFailed}
						</p>
					)}
					{state.action === 'next' && (
						<Button size="lg" onClick={() => setViewing(undefined)}>
							{M.next}
							<ArrowRight aria-hidden="true" />
						</Button>
					)}
					{state.action === 'retry' && (
						<>
							<Button variant="outline" size="lg" disabled={busy} onClick={complete}>
								{M.later}
							</Button>
							<Button
								size="lg"
								disabled={busy}
								onClick={() =>
									retry.mutate(undefined, {
										onSuccess: () => setViewing(undefined),
									})
								}
							>
								{M.retry}
								<ArrowRight aria-hidden="true" />
							</Button>
						</>
					)}
					{state.action === 'finish' && (
						<Button size="lg" disabled={busy} onClick={complete}>
							{M.finish}
							<ArrowRight aria-hidden="true" />
						</Button>
					)}
				</ChallengeFeedback>
			)}
			<ConfirmDialog
				open={exiting}
				onOpenChange={setExiting}
				title={M.exitTitle}
				message={M.exitMessage}
				confirmText={M.exitConfirm}
				cancelText={M.exitCancel}
				onConfirm={() => navigate(R.arcadeTopic(run.topicId))}
			/>
		</div>
	);
}
