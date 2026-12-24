import { Kiu } from '@/shared/brand/kiu';
import { subjectLabel, gradeLabel } from '@/features/curriculum';
import { useNavigate, useParams } from 'react-router-dom';
import { APP_ROUTES as R } from '@/config/app-routes';
import { parseEntityId } from '@/lib/entity-id';
import { getApiErrorMessage } from '@/shared/api/api-error';
import { Clock, Layers, Play, RotateCcw } from '@/shared/icons';
import { Button } from '@/shared/ui/button';
import { LoadError } from '@/shared/ui/load-error';
import { PageHeader } from '@/shared/ui/page-header';
import { Skeleton } from '@/shared/ui/skeleton';
import { ARCADE_MESSAGES as M } from '../configurations/messages.const';
import { useArcadeHistory, useArcadeTopic, useStartArcade } from '../hooks/arcade.queries';
import { PracticeHistory } from '../views/practice-history.view';

export default function ArcadeTopicContainer() {
	const id = parseEntityId(useParams().topicId) ?? 0;
	const navigate = useNavigate();
	const topic = useArcadeTopic(id);
	const history = useArcadeHistory(id || undefined, 1, 5);
	const start = useStartArcade();
	const t = topic.data;

	if (!id || topic.isError)
		return (
			<LoadError
				mode="page"
				title={M.topicMissing}
				message={topic.error ? getApiErrorMessage(topic.error) : undefined}
				onRetry={id ? () => void topic.refetch() : undefined}
			/>
		);

	const begin = (review: boolean) =>
		start.mutate(
			{ topicId: id, review },
			{ onSuccess: (sessionId) => navigate(R.arcadeSession(sessionId)) },
		);

	return (
		<div className="page-data space-y-6">
			<div className="grid gap-5 rounded-container border border-brand-border bg-brand-subtle p-5 lg:grid-cols-[minmax(0,1fr)_18rem] lg:items-center">
				<PageHeader
					icon={<Kiu pose={12} className="w-14 shrink-0 sm:w-20" />}
					actions={
						t && (
							<div className="flex flex-wrap gap-3">
								{t.activeSessionId && (
									<Button
										size="lg"
										onClick={() =>
											navigate(R.arcadeSession(t.activeSessionId!))
										}
									>
										<Play aria-hidden="true" />
										{M.continue}
									</Button>
								)}
								{t.reviewCount > 0 && (
									<Button
										size="lg"
										variant={t.activeSessionId ? 'outline' : 'default'}
										disabled={start.isPending}
										onClick={() => begin(true)}
									>
										{M.review(t.reviewCount)}
									</Button>
								)}
								<Button
									size="lg"
									variant={
										t.activeSessionId || t.reviewCount ? 'outline' : 'default'
									}
									disabled={start.isPending}
									onClick={() => begin(false)}
								>
									{!t.activeSessionId && <Play aria-hidden="true" />}
									{t.activeSessionId ? M.startNew : M.start}
								</Button>
							</div>
						)
					}
					subtitle={M.howToPlay}
					isLoading={!t}
					title={t?.name}
					eyebrow={t && (subjectLabel(t.subject, t.grade) || gradeLabel(t.grade))}
					breadcrumbs={[{ label: M.title, to: R.arcade }, { label: t?.name ?? '' }]}
				/>
				{t ? (
					<section className="grid gap-4 rounded-container border border-border-default bg-surface-default p-4 sm:p-5">
						<span className="flex items-center gap-2">
							<Layers aria-hidden="true" className="size-5" />
							{M.challenges(t.challengeCount)}
						</span>
						<span className="flex items-center gap-2">
							<Clock aria-hidden="true" className="size-5" />
							{M.duration}
						</span>
						<span className="flex items-center gap-2">
							<RotateCcw aria-hidden="true" className="size-5" />
							{M.toReview(t.reviewCount)}
						</span>
					</section>
				) : (
					<Skeleton className="h-28" />
				)}
			</div>
			{history.isError ? (
				<LoadError mode="inline" onRetry={() => void history.refetch()} />
			) : history.data ? (
				<PracticeHistory
					entries={history.data.items}
					more={
						history.data.totalCount > history.data.items.length
							? `${R.arcadeHistory}?topic=${id}`
							: undefined
					}
				/>
			) : (
				<Skeleton className="h-32" />
			)}
		</div>
	);
}
