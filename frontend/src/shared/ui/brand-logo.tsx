import { cn } from '@/shared/lib/cn';

export interface BrandLogoProps {
	roleLabel?: string;
	compact?: boolean;
	inverted?: boolean;
	className?: string;
}

/** Stitch DESIGN.md §4.1: "Q" badge on brand gradient + QuizMate wordmark + optional role label. */
export function BrandLogo({ roleLabel, compact = false, inverted = false, className }: BrandLogoProps) {
	return (
		<div className={cn('inline-flex items-center gap-2.5 select-none', className)}>
			<span
				className="flex size-9 shrink-0 items-center justify-center rounded-control bg-gradient-to-br from-brand-default to-brand-strong font-display text-lg font-extrabold text-white shadow-card"
				aria-hidden="true"
			>
				Q
			</span>
			{!compact && (
				<div className="flex flex-col leading-none">
					<span
						className={cn(
							'font-display text-base font-bold tracking-tight',
							inverted ? 'text-white' : 'text-text-default',
						)}
					>
						QuizMate
					</span>
					{roleLabel && (
						<span
							className={cn(
								'mt-1 text-[10px] font-semibold tracking-[0.08em] uppercase',
								inverted ? 'text-arcade-glow' : 'text-text-muted',
							)}
						>
							{roleLabel}
						</span>
					)}
				</div>
			)}
		</div>
	);
}
