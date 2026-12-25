import * as TabsPrimitive from '@radix-ui/react-tabs';
import type { ReactNode } from 'react';

interface TabsProps<T extends string> {
	value: T;
	onValueChange: (value: T) => void;
	children: ReactNode;
	className?: string;
}

export function Tabs<T extends string>({ value, onValueChange, ...props }: TabsProps<T>) {
	return (
		<TabsPrimitive.Root
			value={value}
			onValueChange={(next) => onValueChange(next as T)}
			{...props}
		/>
	);
}

interface TabListProps {
	label: string;
	items: ReadonlyArray<{ id: string; label: ReactNode }>;
}

export function TabList({ label, items }: TabListProps) {
	return (
		<TabsPrimitive.List className="flex flex-wrap gap-x-1 gap-y-0.5" aria-label={label}>
			{items.map((item) => (
				<TabsPrimitive.Trigger
					key={item.id}
					value={item.id}
					className="min-h-11 shrink-0 cursor-pointer border-b-2 border-transparent px-3 text-xs font-medium text-text-subtle transition-colors focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-focus-ring data-[state=active]:border-brand-default data-[state=active]:font-semibold data-[state=active]:text-brand-strong sm:px-4 sm:text-sm"
				>
					{item.label}
				</TabsPrimitive.Trigger>
			))}
		</TabsPrimitive.List>
	);
}

export const TabPanel = TabsPrimitive.Content;
