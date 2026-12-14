import { Link } from 'react-router-dom';
import { APP_ROUTES as R } from '@/config/app-routes';
import { formatDateTime } from '@/lib/format';
import { ChevronRight } from '@/shared/icons';
import { ARCADE_MESSAGES as M } from '../configurations/messages.const';
import type { ArcadeHistoryResponse } from '../models/response/arcade.response';

export const rowStyles =
	'flex min-h-14 w-full items-center justify-between gap-3 border-b border-border-default p-4 text-left last:border-b-0 hover:bg-surface-muted focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-focus-ring';

export function PracticeHistory({ entries }: { entries: ArcadeHistoryResponse[] }) {
	return (
		<section className="space-y-3">
			<h2 className="type-h2">{M.recent}</h2>
			{entries.length === 0 ? (
				<p className="text-text-subtle">{M.noRecent}</p>
			) : (
				<ul className="rounded-container border border-border-default bg-surface-default">
					{entries.map((entry) => (
						<li key={entry.id}>
							<Link to={R.arcadeSummary(entry.id)} className={rowStyles}>
								<time dateTime={entry.finishedAt} className="min-w-0 flex-1">
									{formatDateTime(entry.finishedAt)}
								</time>
								<span className="type-numeric">
									{M.score(entry.firstCorrect, entry.total)}
								</span>
								<ChevronRight className="size-5" aria-hidden="true" />
							</Link>
						</li>
					))}
				</ul>
			)}
		</section>
	);
}
