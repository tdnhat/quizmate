import { useEffect, useRef, type ReactNode } from 'react';
import { cn } from '@/lib/cn';
import type { LucideIcon } from '@/shared/icons';

interface FeedbackPanelProps {
	icon: LucideIcon;
	title: string;
	description?: string;
	heading?: 'h1' | 'h2' | 'h3';
	focusHeading?: boolean;
	code?: 403 | 404;
	small?: boolean;
	danger?: boolean;
	className?: string;
	children?: ReactNode;
}

export function FeedbackPanel({
	icon: Icon,
	title,
	description,
	heading: Heading = 'h2',
	focusHeading,
	code,
	small,
	danger,
	className,
	children,
}: FeedbackPanelProps) {
	const ref = useRef<HTMLHeadingElement>(null);
	useEffect(() => {
		if (focusHeading) ref.current?.focus();
	}, [focusHeading, title]);
	return (
		<div
			className={cn(
				'flex min-w-0 flex-col items-center justify-center px-4 text-center wrap-anywhere',
				small ? 'py-6' : 'py-12',
				className,
			)}
		>
			<div
				aria-hidden="true"
				className={cn(
					'mb-3 flex items-center justify-center gap-3',
					!small && 'rounded-control bg-surface-muted p-3',
					code && 'mb-6 min-h-28 w-52 max-w-full border border-border-default bg-surface',
					danger ? 'text-feedback-critical' : 'text-brand-on-subtle',
				)}
			>
				<Icon className={small ? 'size-5' : 'size-8'} />
				{code && (
					<span className="font-mono text-4xl sm:text-5xl font-semibold tracking-tight">
						{code}
					</span>
				)}
			</div>
			<Heading
				ref={ref}
				tabIndex={focusHeading ? -1 : undefined}
				className={cn(
					'text-text-primary focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-focus-ring',
					Heading === 'h1' ? 'type-h1' : small ? 'text-sm font-semibold' : 'type-h3',
				)}
			>
				{title}
			</Heading>
			{description && (
				<p className="mt-2 max-w-md text-sm text-text-secondary">{description}</p>
			)}
			{children && (
				<div className="mt-5 flex max-w-full flex-wrap items-center justify-center gap-3">
					{children}
				</div>
			)}
		</div>
	);
}
