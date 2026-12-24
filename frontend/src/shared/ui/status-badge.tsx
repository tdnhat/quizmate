import type { ReactNode } from 'react';
import { AlertCircle, CheckCircle2, Clock } from '@/shared/icons';
import { Badge } from './badge';

const tones = {
	neutral: {
		icon: null,
		pill: 'bg-surface-subtle text-text-secondary',
		color: 'text-text-secondary',
	},
	success: {
		icon: CheckCircle2,
		pill: 'bg-success-subtle text-success-foreground',
		color: 'text-success-foreground',
	},
	warning: {
		icon: Clock,
		pill: 'bg-warning-subtle text-warning-foreground',
		color: 'text-warning-foreground',
	},
	danger: {
		icon: AlertCircle,
		pill: 'bg-danger-subtle text-danger-foreground',
		color: 'text-danger-foreground',
	},
	info: {
		icon: null,
		pill: 'bg-brand-subtle text-brand-on-subtle',
		color: 'text-brand-on-subtle',
	},
} as const;

export function StatusBadge({
	children,
	tone = 'neutral',
}: {
	children: ReactNode;
	tone?: keyof typeof tones;
}) {
	const { icon: Icon, pill, color } = tones[tone];
	return (
		<Badge
			variant="secondary"
			className={`shrink gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold whitespace-normal wrap-anywhere [&>svg]:size-3.5 ${pill}`}
		>
			{Icon && <Icon aria-hidden="true" className={`shrink-0 ${color}`} />}
			<span className="min-w-0">{children}</span>
		</Badge>
	);
}
