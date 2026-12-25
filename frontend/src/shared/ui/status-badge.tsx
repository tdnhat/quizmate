import { AlertCircle, CheckCircle2, Info, MinusCircle, TriangleAlert } from 'lucide-react';
import { cn } from '@/shared/lib/cn';
import type { BadgeTone } from '@/shared/constants/enums';

export interface StatusBadgeProps {
	label: string;
	tone?: BadgeTone;
	className?: string;
}

const toneStyles: Record<BadgeTone, string> = {
	neutral: 'bg-surface-subtle text-text-subtle border-border-subtle',
	info: 'bg-brand-subtle text-on-brand-subtle border-brand-default/25',
	success: 'bg-success-container text-on-success-container border-success-default/25',
	warning: 'bg-warning-container text-on-warning-container border-warning-default/25',
	danger: 'bg-danger-container text-on-danger-container border-danger-default/25',
};

const toneIcons: Record<BadgeTone, typeof Info> = {
	neutral: MinusCircle,
	info: Info,
	success: CheckCircle2,
	warning: TriangleAlert,
	danger: AlertCircle,
};

/** CR-16 / CR-22: Always pairs semantic tone with an icon and translated Vietnamese label. */
export function StatusBadge({ label, tone = 'neutral', className }: StatusBadgeProps) {
	const Icon = toneIcons[tone];
	return (
		<span
			className={cn(
				'inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border px-2.5 py-1 text-xs font-medium leading-none',
				toneStyles[tone],
				className,
			)}
		>
			<Icon className="size-3.5 shrink-0" aria-hidden="true" />
			<span>{label}</span>
		</span>
	);
}
