import * as React from 'react';
import {
	Badge as AstryxBadge,
	type BadgeVariant as AstryxBadgeVariant,
} from '@astryxdesign/core/Badge';
import { Slot } from '@radix-ui/react-slot';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/cn';

const badgeVariants = cva(
	'inline-flex items-center justify-center rounded-md border px-2 py-0.5 text-xs font-medium w-fit whitespace-nowrap shrink-0 [&>svg]:size-3 gap-1 [&>svg]:pointer-events-none focus-visible:border-ring focus-visible:ring-ring/50 focus-visible:ring-[3px] aria-invalid:ring-destructive/20 dark:aria-invalid:ring-destructive/40 aria-invalid:border-destructive transition-[color,box-shadow] overflow-hidden',
	{
		variants: {
			variant: {
				default:
					'border-transparent bg-primary text-primary-foreground [a&]:hover:bg-primary/90',
				secondary:
					'border-transparent bg-secondary text-secondary-foreground [a&]:hover:bg-secondary/90',
				destructive:
					'border-transparent bg-destructive text-white [a&]:hover:bg-destructive/90 focus-visible:ring-destructive/20 dark:focus-visible:ring-destructive/40',
				outline: 'text-foreground [a&]:hover:bg-accent [a&]:hover:text-accent-foreground',
			},
		},
		defaultVariants: {
			variant: 'default',
		},
	},
);

const VARIANT_MAP: Record<
	NonNullable<VariantProps<typeof badgeVariants>['variant']>,
	AstryxBadgeVariant
> = {
	default: 'cyan',
	secondary: 'neutral',
	destructive: 'error',
	outline: 'neutral',
};

function Badge({
	className,
	variant = 'default',
	asChild = false,
	children,
	...props
}: React.ComponentProps<'span'> & VariantProps<typeof badgeVariants> & { asChild?: boolean }) {
	if (asChild) {
		return (
			<Slot
				data-slot="badge"
				className={cn(badgeVariants({ variant }), className)}
				{...props}
			>
				{children}
			</Slot>
		);
	}

	const mappedVariant = variant ? VARIANT_MAP[variant] : 'cyan';

	return (
		<AstryxBadge
			data-slot="badge"
			variant={mappedVariant}
			label={children}
			className={cn(
				'inline-flex max-w-full items-center gap-1 rounded-md px-2 py-0.5 text-xs font-medium',
				variant === 'outline' &&
					'border border-border-default bg-transparent text-text-primary',
				variant === 'secondary' && 'bg-surface-muted text-text-primary',
				variant === 'default' && 'bg-brand-subtle text-brand',
				variant === 'destructive' && 'bg-danger-subtle text-danger-foreground',
				className,
			)}
			{...props}
		/>
	);
}

export { Badge, badgeVariants };
