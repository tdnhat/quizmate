import { Textarea as Control } from '@ui-sdk/react/textarea';
import { cn } from '@/lib/cn';
import { fieldStyles } from './control-styles';

export function Textarea({
	className,
	value,
	defaultValue,
	...props
}: Omit<React.ComponentProps<'textarea'>, 'onSubmit'>) {
	return (
		<Control
			{...props}
			value={value == null ? undefined : String(value)}
			defaultValue={defaultValue == null ? undefined : String(defaultValue)}
			className={cn(
				fieldStyles,
				'field-sizing-content min-h-10 py-2 placeholder:text-text-muted read-only:bg-surface-muted',
				className,
			)}
		/>
	);
}
