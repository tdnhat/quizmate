import type { ReactNode } from 'react';
import { AlertCircle, CheckCircle2, Clock } from '@/shared/icons';
import { Badge } from './badge';

const tones = {
	neutral: { icon: null, color: 'text-text-secondary' },
	success: { icon: CheckCircle2, color: 'text-feedback-positive' },
	warning: { icon: Clock, color: 'text-text-subtle' },
	danger: { icon: AlertCircle, color: 'text-feedback-critical' },
	info: { icon: null, color: 'text-brand-on-subtle' },
} as const;

export function StatusBadge({
	children,
	tone = 'neutral',
}: {
	children: ReactNode;
	tone?: keyof typeof tones;
}) {
	const { icon: Icon, color } = tones[tone];
	return (
		<Badge
			variant="secondary"
			className="shrink gap-1.5 rounded-sm bg-surface-muted px-2.5 py-1 text-sm font-semibold whitespace-normal wrap-anywhere text-text-default [&>svg]:size-4"
		>
			{Icon && <Icon aria-hidden="true" className={`shrink-0 ${color}`} />}
			<span className={Icon ? 'min-w-0' : `min-w-0 ${color}`}>{children}</span>
		</Badge>
	);
}
