import { Link } from 'react-router-dom';
import { APP_ROUTES as R } from '@/config/app-routes';
import { formatDateTime } from '@/lib/format';
import { localize } from '@/lib/language';
import { ChevronRight } from '@/shared/icons';
import { Button } from '@/shared/ui/button';
import { ARCADE_MESSAGES as M } from '../configurations/messages.const';
import type { ArcadeHistoryResponse } from '../models/response/arcade.response';

const rowStyles =
	'flex min-h-14 min-w-0 flex-1 flex-wrap items-center justify-between gap-3 px-4 py-3 text-left sm:p-4 hover:bg-surface-muted focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-focus-ring';

interface ListProps {
	entries: ArcadeHistoryResponse[];
	/** Shows the topic on each row when the list spans several topics. */
	topicName?: (topicId: number) => string;
}

export function HistoryList({ entries, topicName }: ListProps) {
	return (
		<ul className="divide-y divide-border-default overflow-hidden rounded-container border border-border-default bg-surface-default">
			{entries.map((entry) => (
				<li key={entry.id} className="flex flex-wrap items-center gap-2">
					<Link to={R.arcadeSummary(entry.id)} className={rowStyles}>
						<span className="min-w-0 flex-[1_1_10rem] space-y-1">
							{topicName && (
								<strong className="line-clamp-2 wrap-anywhere">
									{topicName(entry.topicId)}
								</strong>
							)}
							<time
								dateTime={entry.finishedAt}
								className="type-small block text-text-subtle"
							>
								{formatDateTime(entry.finishedAt)}
							</time>
						</span>
						<span className="shrink-0 space-y-1 text-right whitespace-nowrap">
							<span className="type-numeric block">
								{M.score(entry.firstCorrect, entry.total)}
							</span>
							{entry.corrected > 0 && (
								<span className="type-small block text-text-subtle">
									{M.correctedCount(entry.corrected)}
								</span>
							)}
						</span>
						{topicName ? (
							<span className="rounded-control border border-border-control bg-surface px-3 py-2 text-sm font-semibold">
								{M.summary}
							</span>
						) : (
							<ChevronRight className="size-5 shrink-0" aria-hidden="true" />
						)}
					</Link>
					{topicName && (
						<Button
							className="me-4 min-h-11 max-sm:ms-4 max-sm:mb-3 max-sm:w-full"
							asChild
						>
							<Link to={R.arcadeTopic(entry.topicId)}>
								{localize('Open topic', 'Mở chủ đề')}
							</Link>
						</Button>
					)}
				</li>
			))}
		</ul>
	);
}

export function PracticeHistory({
	entries,
	more,
}: {
	entries: ArcadeHistoryResponse[];
	more?: string;
}) {
	return (
		<section className="space-y-3">
			<div className="flex flex-wrap items-center justify-between gap-2">
				<h2 className="type-h2">{M.recent}</h2>
				{more && (
					<Button variant="secondary" className="min-h-11" asChild>
						<Link to={more}>
							{M.viewAll}
							<ChevronRight aria-hidden="true" />
						</Link>
					</Button>
				)}
			</div>
			{entries.length === 0 ? (
				<p className="text-text-subtle">{M.noRecent}</p>
			) : (
				<HistoryList entries={entries} />
			)}
		</section>
	);
}
