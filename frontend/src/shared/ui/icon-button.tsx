import type { ComponentProps } from 'react';
import { Button } from './button';
import { Tooltip, TooltipContent, TooltipTrigger } from './tooltip';

type Props = Omit<ComponentProps<typeof Button>, 'size' | 'aria-label'> & {
	label: string;
	disabledReason?: string;
};

export function IconButton({ label, disabledReason, disabled, ...props }: Props) {
	const text = disabled && disabledReason ? disabledReason : label;
	return (
		<Tooltip delay={300}>
			<TooltipTrigger>
				<span
					className="inline-flex"
					role={disabled ? 'group' : undefined}
					tabIndex={disabled ? 0 : undefined}
					aria-label={disabled ? text : undefined}
				>
					<Button
						variant="secondary"
						size="icon"
						aria-label={label}
						disabled={disabled}
						{...props}
					/>
				</span>
			</TooltipTrigger>
			<TooltipContent side="bottom" className="max-w-60 text-xs font-medium">
				{text}
			</TooltipContent>
		</Tooltip>
	);
}
