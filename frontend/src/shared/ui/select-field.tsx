import { Select, SelectContent, SelectTrigger, SelectValue, SelectItem } from './select';
type Props = Omit<React.ComponentProps<'button'>, 'value' | 'onChange' | 'type'> & {
	value?: string | number | null;
	required?: boolean;
	onChange: (value: string) => void;
};
export function SelectField({
	name,
	value,
	disabled,
	required,
	onChange,
	children,
	...trigger
}: Props) {
	return (
		<Select
			name={name}
			disabled={disabled}
			required={required}
			value={String(value ?? '')}
			onValueChange={onChange}
		>
			<SelectTrigger {...trigger}>
				<SelectValue />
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
