import * as React from 'react';

import { Slot } from '@radix-ui/react-slot';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/cn';

const badgeVariants = cva(
	'inline-flex w-fit shrink-0 items-center gap-1 rounded-full px-2.5 py-0.5 type-caption whitespace-nowrap [&>svg]:size-3',
	{
		variants: {
			variant: {
				default: 'bg-brand-subtle text-brand-on-subtle',
				secondary: 'bg-background-sunken text-text-subtle',
				success: 'bg-success-subtle text-(--success-on-subtle)',
				warning: 'bg-warning-subtle text-(--warning-on-subtle)',
				destructive: 'bg-danger-subtle text-danger-hover',
				outline: 'border border-border-control text-text-default',
			},
		},
		defaultVariants: { variant: 'default' },
	},
);

function Badge({
	className,
	variant = 'default',
	asChild = false,
	children,
	...props
}: React.ComponentProps<'span'> & VariantProps<typeof badgeVariants> & { asChild?: boolean }) {
	const Component = asChild ? Slot : 'span';
	return (
		<Component
			data-slot="badge"
			className={cn(badgeVariants({ variant }), 'max-w-full', className)}
			{...props}
		>
			{children}
		</Component>
	);
}

export { Badge };
