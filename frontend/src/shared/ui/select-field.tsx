import { Children, isValidElement } from 'react';
import { Select, SelectContent, SelectTrigger, SelectValue, SelectItem } from './select';
type Props = Omit<React.ComponentProps<'button'>, 'value' | 'onChange' | 'type'> & {
	value?: string | number | null;
	required?: boolean;
	placeholder?: string;
	onChange: (value: string) => void;
};
export function SelectField({
	name,
	value,
	disabled,
	required,
	placeholder,
	onChange,
	children,
	...trigger
}: Props) {
	// Closed menus may not have registered their labels yet. Empty strings are valid options.
	const selected = Children.toArray(children).find(
		(child) =>
			value != null &&
			isValidElement<React.ComponentProps<typeof SelectOption>>(child) &&
			child.type === SelectOption &&
			String(child.props.value) === String(value),
	);
	return (
		<Select
			name={name}
			disabled={disabled}
			required={required}
			value={value == null ? undefined : String(value)}
			onValueChange={onChange}
		>
			<SelectTrigger {...trigger}>
				<SelectValue placeholder={placeholder}>
					{isValidElement<{ children: React.ReactNode }>(selected)
						? selected.props.children
						: undefined}
				</SelectValue>
			</SelectTrigger>
			<SelectContent>{children}</SelectContent>
		</Select>
	);
}
export function SelectOption({
	value,
	...props
}: {
	value: string | number;
	children: React.ReactNode;
	disabled?: boolean;
}) {
	return <SelectItem value={String(value)} {...props} />;
}
