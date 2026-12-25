import * as React from 'react';
import { cn } from '@/shared/lib/cn';

export interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
	variant?: 'default' | 'interactive' | 'selected' | 'subtle';
}

/** CR-13: Clean border-subtle surface with no decorative stripes and no resting shadow. */
export const Card = React.forwardRef<HTMLDivElement, CardProps>(
	({ className, variant = 'default', ...props }, ref) => (
		<div
			ref={ref}
			className={cn(
				'rounded-md border p-4 transition-colors',
				variant === 'default' && 'border-border-subtle bg-surface-default',
				variant === 'subtle' && 'border-border-subtle bg-surface-subtle',
				variant === 'interactive' &&
					'border-border-subtle bg-surface-default hover:border-brand-default/50 cursor-pointer',
				variant === 'selected' &&
					'border-brand-default bg-brand-subtle/40 ring-1 ring-brand-default/25',
				className,
			)}
			{...props}
		/>
	),
);
Card.displayName = 'Card';

export interface KpiCardProps {
	label: string;
	value: string | number;
	delta?: string;
	hint?: string;
	icon?: React.ReactNode;
	className?: string;
}

export function KpiCard({ label, value, delta, hint, icon, className }: KpiCardProps) {
	return (
		<Card className={cn('flex flex-col gap-2 p-5', className)}>
			<div className="flex items-center justify-between gap-2">
				<span className="text-xs font-medium text-text-subtle">{label}</span>
				{icon && <span className="text-brand-strong">{icon}</span>}
			</div>
			<div className="flex items-baseline gap-2">
				<span className="type-numeric text-2xl font-bold text-brand-strong">{value}</span>
				{delta && <span className="type-numeric text-xs font-semibold text-success-default">{delta}</span>}
			</div>
			{hint && <span className="type-caption text-text-muted">{hint}</span>}
		</Card>
	);
}
