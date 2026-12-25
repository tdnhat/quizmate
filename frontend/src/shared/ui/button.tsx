import * as React from 'react';
import { Slot } from '@radix-ui/react-slot';
import { cva, type VariantProps } from 'class-variance-authority';
import { Loader2 } from 'lucide-react';
import { cn } from '@/shared/lib/cn';

const buttonVariants = cva(
	'inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-control font-medium transition-colors cursor-pointer disabled:pointer-events-none disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring select-none',
	{
		variants: {
			variant: {
				primary:
					'bg-brand-default text-on-brand-default shadow-card hover:bg-brand-strong active:bg-brand-strong',
				secondary:
					'bg-surface-default text-text-default border border-border-control shadow-card hover:bg-surface-subtle',
				ghost: 'bg-transparent text-brand-default hover:bg-brand-subtle/70 hover:text-brand-strong',
				danger:
					'bg-danger-default text-white shadow-card hover:bg-on-danger-container active:bg-on-danger-container',
				'danger-outline':
					'bg-surface-default text-danger-default border border-danger-default/40 hover:bg-danger-container/40',
				arcade:
					'bg-arcade-coin text-arcade-stage-deep font-display font-extrabold border-b-4 border-warning-default hover:brightness-105 active:translate-y-0.5 active:border-b-2',
			},
			size: {
				md: 'min-h-[44px] md:min-h-[40px] px-4 py-2 text-sm',
				lg: 'min-h-[44px] px-5 py-2.5 text-sm font-semibold',
				sm: 'min-h-[44px] md:min-h-[40px] px-3 py-1.5 text-sm',
			},
		},
		defaultVariants: {
			variant: 'primary',
			size: 'md',
		},
	},
);

export interface ButtonProps
	extends React.ButtonHTMLAttributes<HTMLButtonElement>,
		VariantProps<typeof buttonVariants> {
	asChild?: boolean;
	isLoading?: boolean;
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
	({ className, variant, size, asChild = false, isLoading = false, children, disabled, ...props }, ref) => {
		const Comp = asChild ? Slot : 'button';
		return (
			<Comp
				ref={ref}
				className={cn(buttonVariants({ variant, size }), className)}
				disabled={disabled || isLoading}
				{...props}
			>
				{asChild ? (
					children
				) : (
					<>
						{isLoading && <Loader2 className="size-4 shrink-0 animate-spin" aria-hidden="true" />}
						{children}
					</>
				)}
			</Comp>
		);
	},
);
Button.displayName = 'Button';
