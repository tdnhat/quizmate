import { Switch as Root, SwitchThumb } from '@ui-sdk/react/switch';

import { cn } from '@/lib/cn';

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
				'inline-flex shrink-0 cursor-pointer items-center border border-input bg-surface transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-danger data-checked:border-brand data-checked:bg-brand',
				'rounded-full p-0.5',
				size === 'sm' ? 'h-5 w-9' : 'h-6 w-10',
				className,
			)}
		>
			<SwitchThumb
				className={cn(
					'rounded-full bg-text-secondary transition-transform data-checked:translate-x-4 data-checked:bg-brand-foreground rtl:data-checked:-translate-x-4',
					size === 'sm' ? 'size-3.5' : 'size-[18px]',
				)}
			/>
		</Root>
	);
}
