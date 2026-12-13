import { Textarea as Control } from '@ui-sdk/react/textarea';
import { cn } from '@/lib/cn';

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
				'border-input placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-ring aria-invalid:ring-destructive/20 dark:aria-invalid:ring-destructive/40 aria-invalid:border-destructive flex field-sizing-content min-h-16 w-full rounded-md border bg-surface text-text-primary px-3 py-2 text-base shadow-xs transition-[color,box-shadow] outline-none focus-visible:ring-2 disabled:cursor-not-allowed disabled:opacity-50 md:text-sm',
				className,
			)}
		/>
	);
}
