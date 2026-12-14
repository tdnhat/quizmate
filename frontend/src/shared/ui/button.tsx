import * as React from 'react';
import { Button as Control } from '@ui-sdk/react/button';
import { Slot } from '@radix-ui/react-slot';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/cn';
import { Loader2 } from '@/shared/icons';
import { controlFocus } from './control-styles';

// Tiles and swatches supply their own layout and pressed styles.
export function ActionButton({ className, ...props }: Omit<React.ComponentProps<typeof Control>, 'className'> & {
	className?: string;
}) {
	return <Control type="button" className={cn(controlFocus, className)} {...props} />;
}

const secondaryStyles =
	'border border-border-control bg-surface-default text-text-default hover:bg-surface-muted active:bg-surface-muted';

const buttonVariants = cva(
	[
		controlFocus,
		"inline-flex max-w-full shrink-0 items-center justify-center gap-2 rounded-control text-center text-sm leading-5 font-medium whitespace-normal break-words [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
		'transition-colors duration-(--duration-fast) active:duration-(--duration-instant) disabled:pointer-events-none disabled:opacity-50 aria-disabled:opacity-50',
	],
	{
		variants: {
			variant: {
				default:
					'bg-brand-default text-text-on-brand hover:bg-brand-strong active:bg-brand-strong',
				destructive:
					'bg-destructive text-white hover:bg-destructive/90 active:bg-destructive/80',
				outline: secondaryStyles,
				secondary: secondaryStyles,
				ghost: 'bg-transparent text-text-primary hover:bg-surface-muted',
				link: 'bg-transparent text-primary underline-offset-4 hover:underline',
			},
			size: {
				default: 'min-h-10 h-auto px-4 py-2 has-[>svg:not([data-spinner])]:px-3',
				sm: 'min-h-8 h-auto py-1 gap-1.5 px-3 has-[>svg:not([data-spinner])]:px-2.5',
				lg: 'min-h-12 h-auto py-2 px-5 has-[>svg:not([data-spinner])]:px-4',
				icon: 'size-11 px-0 md:size-10',
			},
		},
		defaultVariants: {
			variant: 'default',
			size: 'default',
		},
	},
);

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

export { Button, buttonVariants };
