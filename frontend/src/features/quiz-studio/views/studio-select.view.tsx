import type { ComponentProps } from 'react';
import { Select, SelectContent, SelectItem, SelectTrigger } from '@/shared/ui/select';
import { ListFilter } from '@/shared/icons';

type StudioSelectProps = Omit<
	ComponentProps<typeof SelectTrigger>,
	'children' | 'value' | 'onChange'
> & {
	value: string;
	onValueChange: (value: string) => void;
	options: ReadonlyArray<{ value: string; label: string }>;
	compact?: boolean;
};

export function StudioSelect({
	value,
	options,
	onValueChange,
	disabled,
	compact,
	className = '',
	...trigger
}: StudioSelectProps) {
	const label = options.find((option) => option.value === value)?.label;
	return (
		<Select value={value} disabled={disabled} onValueChange={onValueChange}>
			<SelectTrigger {...trigger} className={'studio-dropdown ' + className}>
				{compact ? (
					<ListFilter aria-hidden="true" />
				) : (
					<span className="truncate">{label ?? value}</span>
				)}
			</SelectTrigger>
			<SelectContent className="studio-workbench-overlay studio-dropdown-menu">
				{options.map((option) => (
					<SelectItem key={option.value} value={option.value}>
						{option.label}
					</SelectItem>
				))}
			</SelectContent>
		</Select>
	);
}
