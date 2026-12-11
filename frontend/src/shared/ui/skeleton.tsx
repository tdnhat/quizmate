import * as React from 'react';
import { Skeleton as AstryxSkeleton } from '@astryxdesign/core/Skeleton';
import { cn } from '@/lib/cn';

function Skeleton({ className, ...props }: React.ComponentProps<'div'>) {
	return (
		<AstryxSkeleton
			data-slot="skeleton"
			radius={2}
			className={cn('rounded-md', className)}
			{...props}
		/>
	);
}

export { Skeleton };
