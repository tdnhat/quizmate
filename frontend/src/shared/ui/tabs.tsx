import type { ReactNode } from 'react';
import { Tabs as Root, TabsList, TabsTab } from '@ui-sdk/react/tabs';
import { cn } from '@/lib/cn';

export { TabsPanel } from '@ui-sdk/react/tabs';

export const tabListStyles =
	'view-tabs flex min-w-0 max-w-full items-stretch gap-1 overflow-x-auto border-b border-border-default';

export const tabStyles =
	'inline-flex min-h-11 shrink-0 items-center justify-center gap-2 border-b-2 border-transparent px-3 text-sm font-medium whitespace-nowrap text-text-subtle transition-colors hover:text-text-default focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-focus-ring';

interface TabsProps<T extends string> {
	listClassName?: string;
	label: string;
	items: readonly { value: T; label: string; disabled?: boolean }[];
	value: T;
	onValueChange: (value: T) => void;
	children: ReactNode;
}

export function Tabs<T extends string>({
	listClassName,
	label,
	items,
	value,
	onValueChange,
	children,
}: TabsProps<T>) {
	return (
		<Root
			className="min-w-0 space-y-4"
			value={value}
			onValueChange={(next) => {
				if (next !== null) onValueChange(next);
			}}
		>
			<TabsList aria-label={label} className={cn(tabListStyles, listClassName)}>
				{items.map((item) => (
					<TabsTab
						key={item.value}
						value={item.value}
						disabled={item.disabled}
						className={cn(
							tabStyles,
							'cursor-pointer data-selected:border-brand-default data-selected:text-brand-default data-disabled:cursor-not-allowed data-disabled:opacity-50',
						)}
					>
						{item.label}
					</TabsTab>
				))}
			</TabsList>
			{children}
		</Root>
	);
}
