import * as React from 'react';
import * as TooltipPrimitive from '@radix-ui/react-tooltip';
import { cn } from '@/shared/lib/cn';

export interface IconButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
	/** Mandatory accessible label used for both aria-label and tooltip (CR-26). */
	label: string;
	variant?: 'ghost' | 'secondary' | 'danger';
	disabledReason?: string;
}

const variantClasses: Record<NonNullable<IconButtonProps['variant']>, string> = {
	ghost: 'text-text-subtle hover:bg-surface-subtle hover:text-text-default',
	secondary:
		'bg-surface-default text-text-default border border-border-control hover:bg-surface-subtle',
	danger: 'text-danger-foreground hover:bg-danger-container',
};

export const IconButton = React.forwardRef<HTMLButtonElement, IconButtonProps>(
	({ label, variant = 'ghost', className, disabled, disabledReason, ...props }, ref) => {
		const tooltipText = disabled && disabledReason ? disabledReason : label;

		return (
			<TooltipPrimitive.Provider delayDuration={300}>
				<TooltipPrimitive.Root>
					<TooltipPrimitive.Trigger asChild>
						<span className="inline-flex">
							<button
								ref={ref}
								type="button"
								aria-label={label}
								disabled={disabled}
								className={cn(
									'inline-flex size-11 shrink-0 items-center justify-center rounded-control transition-colors cursor-pointer disabled:pointer-events-none disabled:opacity-45 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring',
									variantClasses[variant],
									className,
								)}
								{...props}
							/>
						</span>
					</TooltipPrimitive.Trigger>
					<TooltipPrimitive.Portal>
						<TooltipPrimitive.Content
							sideOffset={6}
							className="z-50 max-w-[240px] rounded-sm bg-text-default px-2.5 py-1.5 text-xs font-medium text-white shadow-overlay"
						>
							{tooltipText}
						</TooltipPrimitive.Content>
					</TooltipPrimitive.Portal>
				</TooltipPrimitive.Root>
			</TooltipPrimitive.Provider>
		);
	},
);
IconButton.displayName = 'IconButton';
