import * as React from 'react';
import { cn } from '@/lib/cn';

export interface RadioProps extends Omit<React.ComponentProps<'input'>, 'type' | 'onChange'> {
	onCheckedChange?: (checked: boolean) => void;
}

/**
 * A single radio for rows that pair the choice with other inputs, such as the correct-answer
 * mark beside an answer field. Give every radio of a group the same `name`. For a plain list
 * of labelled options, prefer Astryx `RadioList`.
 */
function Radio({ className, onCheckedChange, ...props }: RadioProps) {
	return (
		<input
			type="radio"
			data-slot="radio"
			className={cn(
				'h-4 w-4 shrink-0 cursor-pointer accent-brand focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50',
				className,
			)}
			onChange={(event) => onCheckedChange?.(event.target.checked)}
			{...props}
		/>
	);
}

export { Radio };
