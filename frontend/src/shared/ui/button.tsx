import { buttonVariants } from './button-variants';
import * as React from 'react';
import { Button as Control } from '@ui-sdk/react/button';
import { Slot } from '@radix-ui/react-slot';
import { type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/cn';
import { Loader2 } from '@/shared/icons';
import { controlFocus } from './control-styles';

// Tiles and swatches supply their own layout and pressed styles.
export function ActionButton({ className, ...props }: Omit<React.ComponentProps<typeof Control>, 'className'> & {
	className?: string;
}) {
	return <Control type="button" className={cn(controlFocus, className)} {...props} />;
}

function Button({
	className,
	variant = 'default',
	size = 'default',
	asChild = false,
	disabled,
	loading,
	focusableWhenDisabled,
	type = 'button',
	children,
	'aria-label': ariaLabel,
	...props
}: Omit<React.ComponentProps<'button'>, 'onClick'> & {
	onClick?: React.MouseEventHandler<HTMLElement>;
} & VariantProps<typeof buttonVariants> & {
		asChild?: boolean;
		loading?: boolean;
		focusableWhenDisabled?: boolean;
	}) {
	if (asChild) {
		return (
			<Slot
				aria-label={ariaLabel}
				data-slot="button"
				className={cn(buttonVariants({ variant, size }), className)}
				{...props}
			>
				{children}
			</Slot>
		);
	}

	return (
		<Control
			data-slot="button"
			type={type}
			disabled={disabled || loading}
			focusableWhenDisabled={focusableWhenDisabled}
			aria-busy={loading || undefined}
			aria-label={ariaLabel}
			className={cn(
				buttonVariants({ variant, size }),
				loading !== undefined && 'relative',
				loading !== undefined && size !== 'icon' && 'px-8',
				loading && 'disabled:opacity-100 aria-disabled:opacity-100 [&>svg:not([data-spinner])]:invisible',
				className,
			)}
			{...props}
		>
			{loading && (
				<Loader2
					data-spinner=""
					aria-hidden="true"
					className={cn('absolute size-4 animate-spin', size !== 'icon' && 'start-2')}
				/>
			)}
			{children}
		</Control>
	);
}

export { Button };
