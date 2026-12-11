import * as React from 'react';
import {
	Button as AstryxButton,
	type ButtonSize as AstryxButtonSize,
	type ButtonVariant as AstryxButtonVariant,
} from '@astryxdesign/core/Button';
import { Slot } from '@radix-ui/react-slot';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/cn';

const buttonVariants = cva(
	"inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md text-sm font-medium transition-[color,box-shadow] disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg:not([class*='size-'])]:size-4 shrink-0 [&_svg]:shrink-0 outline-none focus-visible:border-ring focus-visible:ring-ring/50 focus-visible:ring-[3px] aria-invalid:ring-destructive/20 dark:aria-invalid:ring-destructive/40 aria-invalid:border-destructive",
	{
		variants: {
			variant: {
				default: 'bg-primary text-primary-foreground shadow-xs hover:bg-primary/90',
				destructive:
					'bg-destructive text-white shadow-xs hover:bg-destructive/90 focus-visible:ring-destructive/20 dark:focus-visible:ring-destructive/40',
				outline:
					'border border-input bg-background shadow-xs hover:bg-accent hover:text-accent-foreground',
				secondary: 'bg-secondary text-secondary-foreground shadow-xs hover:bg-secondary/80',
				ghost: 'hover:bg-accent hover:text-accent-foreground',
				link: 'text-primary underline-offset-4 hover:underline',
			},
			size: {
				default: 'h-9 px-4 py-2 has-[>svg]:px-3',
				sm: 'h-8 rounded-md gap-1.5 px-3 has-[>svg]:px-2.5',
				lg: 'h-10 rounded-md px-6 has-[>svg]:px-4',
				icon: 'size-9',
			},
		},
		defaultVariants: {
			variant: 'default',
			size: 'default',
		},
	},
);

const VARIANT_MAP: Record<
	NonNullable<VariantProps<typeof buttonVariants>['variant']>,
	AstryxButtonVariant
> = {
	default: 'primary',
	destructive: 'destructive',
	outline: 'secondary',
	secondary: 'secondary',
	ghost: 'ghost',
	link: 'ghost',
};

const SIZE_MAP: Record<
	NonNullable<VariantProps<typeof buttonVariants>['size']>,
	AstryxButtonSize
> = {
	default: 'md',
	sm: 'sm',
	lg: 'lg',
	icon: 'md',
};

function extractTextLabel(node: React.ReactNode): string {
	if (typeof node === 'string' || typeof node === 'number') return String(node);
	if (Array.isArray(node)) return node.map(extractTextLabel).join('').trim();
	if (React.isValidElement<{ children?: React.ReactNode }>(node)) {
		return extractTextLabel(node.props.children);
	}
	return '';
}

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
}: React.ComponentProps<'button'> &
	VariantProps<typeof buttonVariants> & {
		asChild?: boolean;
	}) {
	if (asChild) {
		return (
			<Slot
				data-slot="button"
				className={cn(buttonVariants({ variant, size, className }))}
				{...props}
			>
				{children}
			</Slot>
		);
	}

	const mappedVariant = variant ? VARIANT_MAP[variant] : 'primary';
	const mappedSize = size ? SIZE_MAP[size] : 'md';
	const accessibleLabel = ariaLabel ?? extractTextLabel(children);

	return (
		<AstryxButton
			data-slot="button"
			type={type}
			variant={mappedVariant}
			size={mappedSize}
			isDisabled={disabled}
			label={accessibleLabel}
			aria-label={ariaLabel}
			className={cn(
				size === 'icon' && 'w-9 px-0',
				variant === 'link' && 'underline-offset-4 hover:underline',
				className,
			)}
			{...props}
		>
			{children}
		</AstryxButton>
	);
}

export { Button, buttonVariants };
