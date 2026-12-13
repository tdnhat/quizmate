import { Checkbox as Root, CheckboxIndicator } from '@ui-sdk/react/checkbox';
import { Check, Minus } from 'lucide-react';
import { cn } from '@/lib/cn';

export type CheckboxProps = Omit<React.ComponentProps<typeof Root>, 'onCheckedChange' | 'size'> & {
	onCheckedChange?: (checked: boolean) => void;
};
export function Checkbox({ className, onCheckedChange, checked, ...props }: CheckboxProps) {
	return (
		<Root
			{...props}
			checked={checked}
			onCheckedChange={(next) => onCheckedChange?.(next === true)}
			className={cn(
				'inline-flex shrink-0 cursor-pointer items-center border border-input bg-surface transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-danger data-checked:border-brand data-checked:bg-brand',
				'size-4 justify-center rounded text-brand-foreground data-indeterminate:bg-brand',
				className,
			)}
		>
			<CheckboxIndicator>
				{checked === 'indeterminate' ? (
					<Minus className="size-3.5" />
				) : (
					<Check className="size-3.5" />
				)}
			</CheckboxIndicator>
		</Root>
	);
}
