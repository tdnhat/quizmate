import { cn } from '@/lib/cn';
import { Inbox, SearchX, type LucideIcon } from '@/shared/icons';
import { Button } from '../button';
import { UI_MESSAGES } from '../ui-messages.const';

export interface EmptyStateProps {
	variant: 'none-yet' | 'no-results';
	title: string;
	description: string;
	action?: {
		label: string;
		onClick: () => void;
	};
	onClearFilters?: () => void;
	clearFiltersLabel?: string;
	size?: 'sm' | 'md';
	layout?: 'panel' | 'inline';
	icon?: LucideIcon;
	className?: string;
}

export function EmptyState({
	variant,
	title,
	description,
	action,
	onClearFilters,
	clearFiltersLabel = UI_MESSAGES.common.clearFilters,
	size = 'md',
	layout = 'panel',
	icon,
	className,
}: EmptyStateProps) {
	const Icon = icon ?? (variant === 'no-results' ? SearchX : Inbox);
	const isSmall = size === 'sm';

	if (layout === 'inline') {
		return (
			<div
				className={cn(
					'flex flex-wrap items-center justify-between gap-x-3 gap-y-2 py-2',
					className,
				)}
			>
				<p className="min-w-0 text-sm text-text-secondary">
					<span className="font-medium text-text-primary">{title}.</span> {description}
				</p>
				{variant === 'none-yet' && action && (
					<Button type="button" size="sm" variant="outline" onClick={action.onClick}>
						{action.label}
					</Button>
				)}
				{variant === 'no-results' && onClearFilters && (
					<Button type="button" size="sm" variant="outline" onClick={onClearFilters}>
						{clearFiltersLabel}
					</Button>
				)}
			</div>
		);
	}

	return (
		<div
			className={cn(
				'flex flex-col items-center justify-center rounded-lg border border-dashed border-border-default bg-surface text-center',
				isSmall ? 'px-4 py-8' : 'px-6 py-12',
				className,
			)}
		>
			<div
				className={cn(
					'mb-3 flex items-center justify-center rounded-full bg-surface-subtle text-text-muted',
					isSmall ? 'h-10 w-10' : 'h-12 w-12',
				)}
			>
				<Icon className={isSmall ? 'h-5 w-5' : 'h-6 w-6'} aria-hidden="true" />
			</div>
			<h3
				className={cn('font-semibold text-text-primary', isSmall ? 'text-sm' : 'text-base')}
			>
				{title}
			</h3>
			<p className={cn('mt-1 max-w-md text-text-secondary', isSmall ? 'text-xs' : 'text-sm')}>
				{description}
			</p>
			{variant === 'none-yet' && action && (
				<Button
					type="button"
					onClick={action.onClick}
					className="mt-4 bg-brand text-brand-foreground hover:bg-brand-hover"
					size={isSmall ? 'sm' : 'default'}
				>
					{action.label}
				</Button>
			)}
			{variant === 'no-results' && onClearFilters && (
				<Button
					type="button"
					variant="outline"
					onClick={onClearFilters}
					className="mt-4"
					size={isSmall ? 'sm' : 'default'}
				>
					{clearFiltersLabel}
				</Button>
			)}
		</div>
	);
}
