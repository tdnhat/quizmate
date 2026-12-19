import * as React from 'react';
import { Progress as Root, ProgressTrack, ProgressIndicator } from '@ui-sdk/react/progress';
import { localize } from '@/lib/language';
import { cn } from '@/lib/cn';

type ProgressProps = React.ComponentProps<'div'> & {
	value?: number | null;
	max?: number;
	label?: string;
	variant?: 'accent' | 'success' | 'warning' | 'neutral' | 'error';
};

function Progress({
	className,
	value,
	max = 100,
	label = localize('Progress', 'Tiến độ'),
	variant = 'accent',
	...props
}: ProgressProps) {
	const fill = {
		accent: 'bg-brand',
		success: 'bg-success',
		warning: 'bg-warning',
		neutral: 'bg-text-secondary',
		error: 'bg-danger',
	};
	return (
		<Root
			aria-label={label}
			value={value === undefined ? 0 : value}
			max={max}
			className={cn('h-3 w-full overflow-hidden rounded-full bg-border-default', className)}
			{...props}
		>
			<ProgressTrack className="size-full">
				<ProgressIndicator
					className={cn(
						'h-full w-(--progress-value) rounded-full motion-safe:transition-[width] motion-safe:duration-200 data-indeterminate:w-1/2 motion-safe:data-indeterminate:animate-pulse',
						fill[variant],
					)}
				/>
			</ProgressTrack>
		</Root>
	);
}
export { Progress };
