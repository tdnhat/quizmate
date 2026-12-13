import * as React from 'react';
import { ProgressBar } from '@astryxdesign/core/ProgressBar';
import { cn } from '@/lib/cn';

type ProgressProps = React.ComponentProps<'div'> & {
	value?: number | null;
	max?: number;
	label?: string;
	/** Fill color by meaning; the default is the accent color. */
	variant?: 'accent' | 'success' | 'warning' | 'neutral' | 'error';
};

function Progress({
	className,
	value,
	max = 100,
	label = 'Progress',
	...props
}: ProgressProps) {
	return (
		<ProgressBar
			data-slot="progress"
			label={label}
			isLabelHidden
			value={value ?? 0}
			max={max}
			className={cn('w-full', className)}
			{...props}
		/>
	);
}

export { Progress };
