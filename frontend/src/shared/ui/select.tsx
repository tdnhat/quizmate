import * as SDK from '@ui-sdk/react/select';
import { Check, ChevronDown } from 'lucide-react';
import { cn } from '@/lib/cn';
import { fieldStyles } from './control-styles';
import { UI_MESSAGES } from './ui-messages.const';

export const SelectValue = SDK.SelectValue;
type SelectProps = {
	children: React.ReactNode;
	value?: string;
	defaultValue?: string;
	name?: string;
	disabled?: boolean;
	required?: boolean;
	onValueChange?: (value: string) => void;
};
export function Select(props: SelectProps) {
	const { value, defaultValue, onValueChange, ...rest } = props;
	return (
		<SDK.Select
			placeholder={UI_MESSAGES.common.chooseOption}
			{...rest}
			value={'value' in props ? (value ?? null) : undefined}
			defaultValue={defaultValue}
			onValueChange={(next) => {
				if (typeof next === 'string') onValueChange?.(next);
			}}
		/>
	);
}
export function SelectTrigger({
	children,
	className,
	...props
}: Omit<React.ComponentProps<typeof SDK.SelectTrigger>, 'children'> & {
	children?: React.ReactNode;
}) {
	return (
		<SDK.SelectTrigger
			className={cn(
				fieldStyles,
				'min-h-11 items-center md:min-h-10 justify-between gap-2 data-placeholder:text-text-muted [&_[data-slot=select-value]]:truncate',
				className,
			)}
			{...props}
		>
			{children}
			<ChevronDown aria-hidden="true" className="size-4 shrink-0 text-text-secondary" />
		</SDK.SelectTrigger>
	);
}
export function SelectContent({
	className,
	...props
}: React.ComponentProps<typeof SDK.SelectContent>) {
	return (
		<SDK.SelectContent
			alignItemWithTrigger={false}
			sideOffset={4}
			className={cn(
				'z-50 max-h-[min(20rem,var(--available-height))] min-w-(--anchor-width) max-w-[calc(100vw-1rem)] overflow-auto rounded-container border bg-surface-default p-1 text-sm text-text-default shadow-overlay focus-visible:outline-2 focus-visible:outline-ring',
				className,
			)}
			{...props}
		/>
	);
}
export function SelectItem({
	children,
	className,
	...props
}: Omit<React.ComponentProps<typeof SDK.SelectItem<string>>, 'children'> & {
	children?: React.ReactNode;
}) {
	return (
		<SDK.SelectItem
			className={cn(
				'relative flex min-h-11 wrap-anywhere md:min-h-10 cursor-pointer items-center rounded-control py-1.5 pr-8 pl-2 data-highlighted:ring-2 data-highlighted:ring-inset data-highlighted:ring-ring data-selected:font-medium data-selected:text-brand-on-subtle data-selected:bg-brand-subtle data-highlighted:bg-brand-subtle data-disabled:pointer-events-none data-disabled:opacity-50',
				className,
			)}
			{...props}
		>
			{children}
			<SDK.SelectItemIndicator className="absolute right-2">
				<Check aria-hidden="true" className="size-4" />
			</SDK.SelectItemIndicator>
		</SDK.SelectItem>
	);
}
