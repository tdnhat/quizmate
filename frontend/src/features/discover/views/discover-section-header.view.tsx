import { Link } from 'react-router-dom';
import { ArrowRight } from '@/shared/icons';
import { DISCOVER_MESSAGES } from '../configurations/messages.const';

export interface DiscoverSectionHeaderViewProps {
	title: string;
	subtitle?: string;
	viewAllTo?: string;
}

export function DiscoverSectionHeaderView({
	title,
	subtitle,
	viewAllTo,
}: DiscoverSectionHeaderViewProps) {
	return (
		<div className="flex items-center justify-between gap-2 sm:gap-4">
			<div className="min-w-0">
				<h2 className="text-balance text-lg font-semibold text-text-primary sm:text-xl">
					{title}
				</h2>
				{subtitle && <p className="text-sm text-text-secondary">{subtitle}</p>}
			</div>

			{viewAllTo && (
				<Link
					to={viewAllTo}
					className="flex min-h-11 shrink-0 items-center gap-1.5 rounded-control text-sm font-medium text-brand hover:text-brand-hover focus-visible:ring-2 focus-visible:ring-focus-ring"
				>
					<span>{DISCOVER_MESSAGES.viewAll}</span>
					<ArrowRight className="h-4 w-4" aria-hidden="true" />
				</Link>
			)}
		</div>
	);
}
