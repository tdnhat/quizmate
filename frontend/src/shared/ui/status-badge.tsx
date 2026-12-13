import type { ReactNode } from 'react';
import { cn } from '@/lib/cn';

const tones = {
	neutral: 'bg-surface-muted text-text-secondary',
	success: 'bg-success-subtle text-success-foreground',
	warning: 'bg-warning-subtle text-warning-foreground',
	danger: 'bg-danger-subtle text-danger-foreground',
	info: 'bg-info-subtle text-info-foreground',
} as const;

export function StatusBadge({
	children,
	tone = 'neutral',
}: {
	children: ReactNode;
	tone?: keyof typeof tones;
}) {
	return (
		<span
			className={cn(
				'inline-flex w-fit max-w-full items-center rounded-sm px-2 py-0.5 text-xs leading-5 font-medium [overflow-wrap:anywhere]',
				tones[tone],
			)}
		>
			{children}
		</span>
	);
}
