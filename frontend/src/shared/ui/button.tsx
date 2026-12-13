import * as React from 'react';
import { Button as Control } from '@ui-sdk/react/button';
import { Slot } from '@radix-ui/react-slot';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/cn';

const buttonVariants = cva(
	"inline-flex max-w-full items-center justify-center gap-1.5 whitespace-normal break-words rounded-md text-center text-sm leading-5 font-medium transition-colors disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg:not([class*='size-'])]:size-4 shrink-0 [&_svg]:shrink-0 outline-none focus-visible:border-ring focus-visible:ring-ring focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-offset-surface aria-invalid:ring-destructive/20 dark:aria-invalid:ring-destructive/40 aria-invalid:border-destructive",
	{
		variants: {
			variant: {
				default: 'bg-brand text-brand-foreground hover:bg-brand-hover',
				destructive:
					'bg-destructive text-white hover:bg-destructive/90 focus-visible:ring-destructive/20 dark:focus-visible:ring-destructive/40',
				outline: 'border border-input bg-surface text-text-primary hover:bg-surface-muted',
				secondary: 'bg-secondary text-secondary-foreground hover:bg-secondary/80',
				ghost: 'bg-transparent text-text-primary hover:bg-surface-muted',
				link: 'bg-transparent text-primary underline-offset-4 hover:underline',
			},
			size: {
				default: 'min-h-9 h-auto px-4 py-2 has-[>svg]:px-3',
				sm: 'min-h-8 h-auto py-1 rounded-md gap-1.5 px-3 has-[>svg]:px-2.5',
				lg: 'min-h-10 h-auto py-2 rounded-md px-6 has-[>svg]:px-4',
				icon: 'size-9 px-0',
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
	type = 'button',
	children,
	'aria-label': ariaLabel,
	...props
}: Omit<React.ComponentProps<'button'>, 'onClick'> & {
	onClick?: React.MouseEventHandler<HTMLElement>;
} & VariantProps<typeof buttonVariants> & {
		asChild?: boolean;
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
			disabled={disabled}
			aria-label={ariaLabel}
			className={cn(buttonVariants({ variant, size }), className)}
			{...props}
		>
			{children}
		</Control>
	);
}

export { Button, buttonVariants };
