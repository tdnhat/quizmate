import { Checkbox as Root, CheckboxIndicator } from '@ui-sdk/react/checkbox';
import { Check, Minus } from 'lucide-react';
import { cn } from '@/lib/cn';
import { choiceStyles } from './control-styles';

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
				choiceStyles,
				'size-6 justify-center rounded-control text-text-on-brand data-checked:bg-brand-default data-indeterminate:border-brand-default data-indeterminate:bg-brand-default',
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
