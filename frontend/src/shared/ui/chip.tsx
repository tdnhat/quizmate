import type { ComponentPropsWithoutRef } from 'react';
import { cn } from '@/shared/lib/cn';

type ChipProps = Omit<ComponentPropsWithoutRef<'button'>, 'type' | 'aria-pressed'>;

const base = 'cursor-pointer rounded-full border font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring';

export function FilterChip({ selected, className, ...props }: ChipProps & { selected: boolean }) {
	return (
		<button
			type="button"
			aria-pressed={selected}
			className={cn(
				base,
				'min-h-9.5 shrink-0 px-4 text-sm',
				selected
					? 'border-brand-default bg-brand-subtle text-on-brand-subtle font-semibold'
					: 'border-border-control bg-surface-default text-text-subtle hover:bg-surface-subtle',
				className,
			)}
			{...props}
		/>
	);
}

export function PromptChip({ className, ...props }: ChipProps) {
	return (
		<button
			type="button"
			className={cn(
				base,
				'border-border-control bg-surface-default px-3 py-1.5 text-xs text-text-subtle hover:border-brand-default hover:text-brand-strong',
				className,
			)}
			{...props}
		/>
	);
}
