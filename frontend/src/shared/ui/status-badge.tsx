import type { ReactNode } from 'react';
import { Badge } from './badge';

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
		<Badge variant="secondary" className={`max-w-full whitespace-normal wrap-anywhere ${tones[tone]}`}>
			{children}
		</Badge>
	);
}
