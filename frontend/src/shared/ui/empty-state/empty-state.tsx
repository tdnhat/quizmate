import { Link } from 'react-router-dom';
import { cn } from '@/lib/cn';
import { Inbox, SearchX, type LucideIcon } from '@/shared/icons';
import { Button } from '../button';
import { FeedbackPanel } from '../feedback-panel';
import { UI_MESSAGES } from '../ui-messages.const';

export interface EmptyStateProps {
	variant: 'none-yet' | 'no-results' | 'not-found';
	title: string;
	heading?: 'h2' | 'h3';
	description?: string;
	action?: { label: string } & ({ onClick: () => void } | { to: string });
	onClearFilters?: () => void;
	clearFiltersLabel?: string;
	size?: 'sm' | 'md';
	layout?: 'panel' | 'inline' | 'page';
	icon?: LucideIcon;
	className?: string;
}

export function EmptyState({
	variant,
	title,
	heading,
	description,
	action,
	onClearFilters,
	clearFiltersLabel = UI_MESSAGES.common.clearFilters,
	size = 'md',
	layout = 'panel',
	icon,
	className,
}: EmptyStateProps) {
	const Icon = icon ?? (variant === 'none-yet' ? Inbox : SearchX);
	const inline = layout === 'inline';
	const small = size === 'sm';
	const buttonProps = {
		variant: inline || variant === 'no-results' ? 'outline' : 'default',
		size: inline || small ? 'sm' : 'default',
		className: 'max-md:min-h-11',
	} as const;
	const primary =
		variant === 'no-results'
			? onClearFilters && { label: clearFiltersLabel, onClick: onClearFilters }
			: action;
	const button =
		primary &&
		('to' in primary ? (
			<Button {...buttonProps} asChild>
				<Link to={primary.to}>{primary.label}</Link>
			</Button>
		) : (
			<Button {...buttonProps} type="button" onClick={primary.onClick}>
				{primary.label}
			</Button>
		));

	if (inline)
		return (
			<div className={cn('flex flex-wrap items-center gap-3 py-2 text-sm', className)}>
				<Icon aria-hidden="true" className="size-5 shrink-0 text-text-muted" />
				<div className="min-w-0 flex-1 basis-48 wrap-anywhere">
					<p className="font-medium text-text-primary">{title}</p>
					{description && <p className="text-text-secondary">{description}</p>}
				</div>
				{button}
			</div>
		);

	return (
		<FeedbackPanel
			icon={Icon}
			title={title}
			description={description}
			small={small}
			heading={
				layout === 'page' ? 'h1' : (heading ?? (variant === 'not-found' ? 'h2' : 'h3'))
			}
			focusHeading={variant === 'not-found'}
			className={cn(
				layout === 'panel' && 'embedded-panel rounded-lg border border-border-default bg-surface',
				className,
			)}
		>
			{button}
		</FeedbackPanel>
	);
}
