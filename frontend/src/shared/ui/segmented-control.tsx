import type { ReactNode } from 'react';
import { SegmentedControl as Root, SegmentedControlItem } from '@ui-sdk/react/segmented-control';
import { cn } from '@/lib/cn';
import { controlFocus } from './control-styles';

interface SegmentedControlProps<T extends string> {
	label: string;
	items: readonly { value: T; label: string; icon?: ReactNode; disabled?: boolean }[];
	value: T;
	onValueChange: (value: T) => void;
	className?: string;
	itemClassName?: string;
	isCompact?: boolean;
	size?: 'sm' | 'md';
}

export function SegmentedControl<T extends string>({
	label,
	items,
	value,
	onValueChange,
	className,
	itemClassName,
	isCompact,
	size = 'md',
}: SegmentedControlProps<T>) {
	return (
		<Root
			value={value}
			onValueChange={(next) => {
				if (next !== null) onValueChange(next);
			}}
			aria-label={label}
			className={cn(
				'inline-flex max-w-full flex-wrap items-center gap-1 rounded-container bg-surface-muted p-1',
				className,
			)}
		>
			{items.map((item) => (
				<SegmentedControlItem
					key={item.value}
					value={item.value}
					disabled={item.disabled}
					aria-label={item.label}
					className={cn(
						controlFocus,
						'inline-flex max-w-full cursor-pointer items-center justify-center gap-2 rounded-control text-sm font-medium text-text-subtle [overflow-wrap:anywhere] hover:text-text-default data-checked:bg-surface-default data-checked:text-text-default data-checked:ring-1 data-checked:ring-border-control data-disabled:cursor-not-allowed data-disabled:opacity-50',
						isCompact && 'flex-1',
						size === 'sm' ? 'min-h-8 px-2' : 'min-h-10 px-3',
						itemClassName,
					)}
				>
					{item.icon}
					{(!isCompact || !item.icon) && item.label}
				</SegmentedControlItem>
			))}
		</Root>
	);
}
