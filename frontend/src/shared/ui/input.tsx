import { Input as Control } from '@ui-sdk/react/input';
import { cn } from '@/lib/cn';
import { fieldStyles } from './control-styles';

export function Input({ className, value, defaultValue, ...props }: React.ComponentProps<'input'>) {
	return (
		<Control
			{...props}
			value={value == null ? undefined : String(value)}
			defaultValue={defaultValue == null ? undefined : String(defaultValue)}
			className={cn(
				fieldStyles,
				'h-10 py-1 placeholder:text-text-muted read-only:bg-surface-muted file:inline-flex file:h-7 file:border-0 file:bg-transparent file:text-sm file:font-medium selection:bg-primary selection:text-primary-foreground',
				className,
			)}
		/>
	);
}
