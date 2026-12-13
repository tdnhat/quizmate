import * as SDK from '@ui-sdk/react/select';
import { Check, ChevronDown } from 'lucide-react';
import { cn } from '@/lib/cn';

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
				'flex h-9 w-full min-w-0 items-center justify-between gap-2 rounded-md border border-input bg-surface px-3 text-sm text-text-primary shadow-xs outline-none hover:border-brand focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-danger data-placeholder:text-text-muted [&_[data-slot=select-value]]:truncate',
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
				'z-50 max-h-[min(20rem,var(--available-height))] min-w-(--anchor-width) max-w-[calc(100vw-1rem)] overflow-auto rounded-lg border bg-surface p-1 text-sm text-text-primary shadow-lg focus-visible:outline-2 focus-visible:outline-ring',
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
				'relative flex min-h-9 cursor-pointer items-center rounded-md py-1.5 pr-8 pl-2 data-highlighted:ring-2 data-highlighted:ring-inset data-highlighted:ring-ring data-selected:font-medium data-selected:text-brand data-highlighted:bg-brand-subtle data-disabled:pointer-events-none data-disabled:opacity-50',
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
