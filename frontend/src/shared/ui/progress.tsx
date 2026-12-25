import * as React from 'react';
import { cn } from '@/shared/lib/cn';

export type ProgressTone = 'brand' | 'success' | 'warning' | 'danger' | 'gradient';

const ringSizeMap = {
	sm: { container: 'size-24', svg: 'size-20', value: 'text-lg' },
	md: { container: 'size-20 sm:size-28 lg:size-32', svg: 'size-16 sm:size-24 lg:size-28', value: 'text-base sm:text-xl lg:text-2xl' },
	lg: { container: 'size-32 sm:size-36', svg: 'size-28 sm:size-32', value: 'text-2xl sm:text-3xl' },
} as const;

const ringStrokeVar: Record<Exclude<ProgressTone, 'gradient'>, string> = {
	brand: 'var(--brand-default)',
	success: 'var(--success-default)',
	warning: 'var(--warning-default)',
	danger: 'var(--danger-default)',
};

const ringTextClass: Record<Exclude<ProgressTone, 'gradient'>, string> = {
	brand: 'text-brand-strong',
	success: 'text-success-default',
	warning: 'text-warning-default',
	danger: 'text-danger-default',
};

export interface ProgressRingProps {
	value: number;
	max?: number;
	size?: keyof typeof ringSizeMap;
	tone?: Exclude<ProgressTone, 'gradient'>;
	centerValue: React.ReactNode;
	centerLabel?: string;
	ariaLabel?: string;
	className?: string;
}

/** Circular SVG progress ring matching Stitch HomeDiscover, C1PersonalResults & C2SkillMapMistakes. */
export function ProgressRing({
	value,
	max = 100,
	size = 'md',
	tone = 'brand',
	centerValue,
	centerLabel,
	ariaLabel,
	className,
}: ProgressRingProps) {
	const safeMax = Math.max(1, max);
	const ratio = Math.min(100, Math.max(0, (value / safeMax) * 100));
	const sizing = ringSizeMap[size];
	const radius = 42;
	const circumference = 2 * Math.PI * radius;
	const dashOffset = circumference * (1 - ratio / 100);

	return (
		<div
			role="progressbar"
			aria-valuenow={Math.round(value)}
			aria-valuemin={0}
			aria-valuemax={Math.round(safeMax)}
			aria-label={ariaLabel}
			className={cn(
				'relative flex shrink-0 items-center justify-center rounded-full border border-border-subtle bg-surface-default shadow-card',
				sizing.container,
				className,
			)}
		>
			<svg viewBox="0 0 100 100" className={cn('-rotate-90', sizing.svg)} aria-hidden="true">
				<circle
					cx="50"
					cy="50"
					r={radius}
					fill="none"
					stroke="var(--border-subtle)"
					strokeWidth="10"
				/>
				<circle
					cx="50"
					cy="50"
					r={radius}
					fill="none"
					stroke={ringStrokeVar[tone]}
					strokeWidth="10"
					strokeLinecap={ratio > 0 ? 'round' : 'butt'}
					strokeDasharray={circumference}
					strokeDashoffset={dashOffset}
					className="transition-[stroke-dashoffset] duration-300"
				/>
			</svg>
			<div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center leading-tight">
				<span className={cn('type-numeric font-bold', sizing.value, ringTextClass[tone])}>
					{centerValue}
				</span>
				{centerLabel && (
					<span className="mt-0.5 text-[11px] font-medium text-text-muted">{centerLabel}</span>
				)}
			</div>
		</div>
	);
}

const barFillClass: Record<ProgressTone, string> = {
	brand: 'bg-brand-default',
	success: 'bg-success-default',
	warning: 'bg-warning-default',
	danger: 'bg-danger-default',
	gradient: 'bg-gradient-to-r from-brand-default to-brand-strong',
};

export interface ProgressBarProps {
	value: number;
	max?: number;
	tone?: ProgressTone;
	size?: 'sm' | 'md';
	ariaLabel?: string;
	className?: string;
	rounded?: boolean;
}

/** Linear progress bar matching Stitch subject/skill mastery cards & QuizTaking top bar. */
export function ProgressBar({
	value,
	max = 100,
	tone = 'brand',
	size = 'sm',
	ariaLabel,
	className,
	rounded = true,
}: ProgressBarProps) {
	const safeMax = Math.max(1, max);
	const percent = Math.min(100, Math.max(0, (value / safeMax) * 100));

	return (
		<div
			role="progressbar"
			aria-valuenow={Math.round(value)}
			aria-valuemin={0}
			aria-valuemax={Math.round(safeMax)}
			aria-label={ariaLabel}
			className={cn(
				'w-full overflow-hidden bg-surface-subtle',
				size === 'sm' ? 'h-1.5' : 'h-2.5',
				rounded && 'rounded-full',
				className,
			)}
		>
			<div
				className={cn('h-full transition-all duration-300', rounded && 'rounded-full', barFillClass[tone])}
				style={{ width: `${percent}%` }}
			/>
		</div>
	);
}
