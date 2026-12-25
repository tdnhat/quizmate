import * as React from 'react';
import { AlertCircle, CheckCircle2, Info, TriangleAlert } from 'lucide-react';
import { cn } from '@/shared/lib/cn';
import type { BadgeTone } from '@/shared/constants/enums';

export interface AlertProps extends React.HTMLAttributes<HTMLDivElement> {
	tone?: Exclude<BadgeTone, 'neutral'>;
	title?: string;
	action?: React.ReactNode;
}

const alertConfig: Record<
	Exclude<BadgeTone, 'neutral'>,
	{ icon: typeof Info; border: string; iconColor: string; titleColor: string }
> = {
	info: {
		icon: Info,
		border: 'border-brand-default/35',
		iconColor: 'text-brand-default',
		titleColor: 'text-on-brand-subtle',
	},
	success: {
		icon: CheckCircle2,
		border: 'border-success-default/35',
		iconColor: 'text-success-default',
		titleColor: 'text-on-success-container',
	},
	warning: {
		icon: TriangleAlert,
		border: 'border-warning-default/35',
		iconColor: 'text-warning-default',
		titleColor: 'text-on-warning-container',
	},
	danger: {
		icon: AlertCircle,
		border: 'border-danger-default/40',
		iconColor: 'text-danger-foreground',
		titleColor: 'text-danger-foreground',
	},
};

export function Alert({ tone = 'info', title, action, children, className, ...props }: AlertProps) {
	const cfg = alertConfig[tone];
	const Icon = cfg.icon;

	return (
		<div
			role={tone === 'danger' ? 'alert' : 'status'}
			className={cn(
				'flex flex-col gap-3 rounded-control border bg-surface-default p-4 sm:flex-row sm:items-start sm:justify-between',
				cfg.border,
				className,
			)}
			{...props}
		>
			<div className="flex items-start gap-3 min-w-0">
				<Icon className={cn('mt-0.5 size-5 shrink-0', cfg.iconColor)} aria-hidden="true" />
				<div className="min-w-0 space-y-1">
					{title && <p className={cn('text-sm font-semibold', cfg.titleColor)}>{title}</p>}
					<div className="text-sm text-text-subtle">{children}</div>
				</div>
			</div>
			{action && <div className="shrink-0">{action}</div>}
		</div>
	);
}
