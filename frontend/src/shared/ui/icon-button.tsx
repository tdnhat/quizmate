import type { ComponentProps } from 'react';
import { Button } from './button';
import { Tooltip, TooltipContent, TooltipTrigger } from './tooltip';

type Props = Omit<ComponentProps<typeof Button>, 'size' | 'aria-label'> & {
	label: string;
	disabledReason?: string;
};

export function IconButton({ label, disabledReason, disabled, ...props }: Props) {
	const text = disabled && disabledReason ? disabledReason : label;
	const button = (
		<Button variant="ghost" size="icon" aria-label={label} disabled={disabled} {...props} />
	);
	return (
		<Tooltip delay={300}>
			<TooltipTrigger>
				{disabled ? (
					<span className="inline-flex" role="group" tabIndex={0} aria-label={text}>
						{button}
					</span>
				) : button}
			</TooltipTrigger>
			<TooltipContent side="bottom" className="max-w-60 text-xs font-medium">
				{text}
			</TooltipContent>
		</Tooltip>
	);
}
