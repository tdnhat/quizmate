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
		<div className="flex items-end justify-between gap-4">
			<div>
				<h2 className="text-xl font-bold text-text-primary">{title}</h2>
				{subtitle && <p className="text-sm text-text-secondary">{subtitle}</p>}
			</div>

			{viewAllTo && (
				<Link
					to={viewAllTo}
					className="flex shrink-0 items-center gap-1.5 text-sm font-medium text-brand hover:text-brand-hover"
				>
					<span>{DISCOVER_MESSAGES.viewAll}</span>
					<ArrowRight className="h-4 w-4" aria-hidden="true" />
				</Link>
			)}
		</div>
	);
}
