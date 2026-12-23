import { Kiu } from '@/shared/brand/kiu';
import { Navigate, useNavigate, useParams } from 'react-router-dom';
import { APP_ROUTES as R } from '@/config/app-routes';
import { parseEntityId } from '@/lib/entity-id';
import { formatDateTime } from '@/lib/format';
import { getApiErrorMessage, isApiError } from '@/shared/api/api-error';
import { Play } from '@/shared/icons';
import { Button } from '@/shared/ui/button';
import { LoadError } from '@/shared/ui/load-error';
import { StatusBadge } from '@/shared/ui/status-badge';
import { PageHeader } from '@/shared/ui/page-header';
import { Skeleton } from '@/shared/ui/skeleton';
import { ARCADE_MESSAGES as M } from '../configurations/messages.const';
import { useArcadeSummary, useArcadeTopic, useStartArcade } from '../hooks/arcade.queries';
import { describe } from '../models/challenge.model';
import { resolveArcadeItemCopy } from '../utils/item-presentation.utility';
import { toChallenge } from '../utils/session-state';
import { PromptText } from '../views/prompt-text.view';

export default function ArcadeSummaryContainer() {
	const id = parseEntityId(useParams().sessionId) ?? 0;
	const navigate = useNavigate();
	const summary = useArcadeSummary(id);
	const s = summary.data;
	const topic = useArcadeTopic(s?.topicId ?? 0);
	const start = useStartArcade();
	const t = topic.data;

	// An unfinished session has no summary yet: send the learner back to it.
	if (isApiError(summary.error) && summary.error.status === 409)
		return <Navigate to={R.arcadeSession(id)} replace />;
	if (!id || summary.isError)
		return (
			<LoadError
				mode="page"
				title={M.summaryMissing}
				message={summary.error ? getApiErrorMessage(summary.error) : undefined}
				onRetry={id ? () => void summary.refetch() : undefined}
			/>
		);
	if (!s) return <Skeleton className="h-60" />;

	const begin = (review: boolean) =>
		start.mutate(
			{ topicId: s.topicId, review },
			{ onSuccess: (sessionId) => navigate(R.arcadeSession(sessionId)) },
		);
	const due = t?.reviewCount ?? 0;
	const corrected = new Set(s.correctedPositions);
	const mistakes = [...s.mistakes].sort(
		(a, b) => Number(corrected.has(a.position)) - Number(corrected.has(b.position)),
	);

	return (
		<div className="page-data space-y-6">
			<div className="grid items-center gap-6 rounded-container border border-brand-border bg-brand-subtle p-5 lg:grid-cols-2">
				<PageHeader
					icon={<Kiu pose={6} className="w-14 shrink-0 sm:w-20" />}
					title={M.summary}
					eyebrow={t?.name}
					subtitle={formatDateTime(s.finishedAt)}
					breadcrumbs={[
						{ label: M.title, to: R.arcade },
						{ label: t?.name ?? '', to: R.arcadeTopic(s.topicId) },
						{ label: M.summary },
					]}
				/>
				<section className="space-y-2 text-center rounded-container border border-border-default bg-surface-default p-4 sm:space-y-3 sm:p-6">
					<h2 className="type-h3">{M.firstTry}</h2>
					<p className="type-display font-bold text-brand-strong tabular-nums">
						{s.firstCorrect} / {s.total}
					</p>
					<p>
						{s.firstCorrect === s.total
							? M.perfect
							: M.summaryLine(s.corrected, s.remaining)}
					</p>
					{t && (
						<p className="type-small text-text-subtle">
							{M.topicReview} · {M.toReview(due)}
						</p>
					)}
				</section>
			</div>
			<div className="grid gap-3 sm:flex sm:flex-wrap">
				{due > 0 && (
					<Button size="lg" disabled={start.isPending} onClick={() => begin(true)}>
						{M.review(due)}
					</Button>
				)}
				<Button
					size="lg"
					variant={due ? 'outline' : 'default'}
					onClick={() => navigate(R.arcade)}
				>
					{M.anotherTopic}
				</Button>
				{t && (
					<Button
						size="lg"
						variant="outline"
						disabled={start.isPending}
						onClick={() => begin(false)}
					>
						<Play aria-hidden="true" />
						{M.practiceAgain}
					</Button>
				)}
			</div>
			{s.mistakes.length > 0 && (
				<section className="space-y-3">
					<h2 className="type-h2">{M.mistakes}</h2>
					{mistakes.map((item) => {
						const challenge = toChallenge(item);
						return (
							<article
								key={item.position}
								className="space-y-2 rounded-container border border-border-default bg-surface-default p-4"
							>
								<div className="flex flex-wrap items-center gap-2">
									<span className="type-small text-text-subtle">
										{resolveArcadeItemCopy(item).gameLabel}
									</span>
									{corrected.has(item.position) ? (
										<StatusBadge tone="success">{M.correctedBadge}</StatusBadge>
									) : (
										<StatusBadge tone="warning">{M.stillToReview}</StatusBadge>
									)}
								</div>
								<h3 className="type-h3">
									<PromptText prompt={item.prompt} slots={item.slots} />
								</h3>
								<details
									open={!corrected.has(item.position)}
									className="space-y-2 wrap-anywhere"
								>
									<summary className="cursor-pointer py-2 font-medium text-brand-default">
										{M.seeExplanation}
									</summary>
									{item.steps.length > 0 && (
										<ol className="list-inside list-decimal">
											{item.steps.map((step, i) => (
												<li key={i}>{step}</li>
											))}
										</ol>
									)}
									{item.feedback && (
										<>
											<p>
												{M.yourAnswer} ·{' '}
												{describe(challenge, item.feedback.answer)}
											</p>
											<p>
												{M.correctAnswer} ·{' '}
												<strong>
													{describe(challenge, item.feedback.solution)}
												</strong>
											</p>
											<p className="text-text-subtle">
												{item.feedback.explanation}
											</p>
										</>
									)}
								</details>
							</article>
						);
					})}
				</section>
			)}
		</div>
	);
}
