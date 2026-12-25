import * as React from 'react';
import { cn } from '@/shared/lib/cn';

export interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
	variant?: 'default' | 'interactive' | 'selected' | 'subtle' | 'hero' | 'hero-tinted';
	padding?: 'none' | 'sm' | 'md' | 'lg';
}

const cardPaddingMap: Record<NonNullable<CardProps['padding']>, string> = {
	none: 'p-0',
	sm: 'p-3.5',
	md: 'p-4 sm:p-5',
	lg: 'p-5 sm:p-7',
};

/** Clean border-subtle surface aligned with Stitch tokens (radius-container/hero + shadow-card). */
export const Card = React.forwardRef<HTMLDivElement, CardProps>(
	({ className, variant = 'default', padding, ...props }, ref) => {
		const isHero = variant === 'hero' || variant === 'hero-tinted';
		const resolvedPadding = padding ?? (isHero ? 'lg' : 'md');
		return (
			<div
				ref={ref}
				className={cn(
					'border transition-all',
					isHero ? 'rounded-hero' : 'rounded-container',
					cardPaddingMap[resolvedPadding],
					variant === 'default' && 'border-border-subtle bg-surface-default shadow-card',
					variant === 'subtle' && 'border-border-subtle bg-surface-subtle',
					variant === 'interactive' &&
						'border-border-subtle bg-surface-default shadow-card hover:border-brand-default hover:shadow-card-hover cursor-pointer',
					variant === 'selected' &&
						'border-2 border-brand-default bg-brand-subtle/35 shadow-card',
					variant === 'hero' && 'border-border-subtle bg-surface-default shadow-card',
					variant === 'hero-tinted' &&
						'border-brand-default/20 bg-gradient-to-br from-surface-hero-from via-surface-default to-surface-hero-to shadow-card',
					className,
				)}
				{...props}
			/>
		);
	},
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
