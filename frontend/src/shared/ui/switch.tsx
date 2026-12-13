import { Switch as Root, SwitchThumb } from '@ui-sdk/react/switch';
import { cn } from '@/lib/cn';
import { choiceStyles } from './control-styles';

export type SwitchProps = Omit<React.ComponentProps<typeof Root>, 'onCheckedChange' | 'size'> & {
	onCheckedChange?: (checked: boolean) => void;
	size?: 'sm' | 'md';
};
export function Switch({ className, onCheckedChange, size = 'md', ...props }: SwitchProps) {
	return (
		<Root
			{...props}
			onCheckedChange={(next) => onCheckedChange?.(next === true)}
			className={cn(
				choiceStyles,
				'rounded-full p-0.5 data-checked:bg-brand-default',
				size === 'sm' ? 'h-5 w-9' : 'h-6 w-10',
				className,
			)}
		>
			<SwitchThumb
				className={cn(
					'rounded-full bg-text-secondary transition-transform data-checked:translate-x-4 data-checked:bg-text-on-brand rtl:data-checked:-translate-x-4',
					size === 'sm' ? 'size-3.5' : 'size-[18px]',
				)}
			/>
		</Root>
	);
}
