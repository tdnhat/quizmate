import { Label as Control } from '@ui-sdk/react/label';
import * as React from 'react';
import { cn } from '@/lib/cn';

function Label({ className, ...props }: React.ComponentProps<'label'>) {
	return (
		<Control
			data-slot="label"
			className={cn(
				'flex items-center gap-1.5 text-sm leading-snug wrap-anywhere font-medium select-none group-data-[disabled=true]:pointer-events-none group-data-[disabled=true]:opacity-50 peer-disabled:cursor-not-allowed peer-disabled:opacity-50',
				className,
			)}
			{...props}
		/>
	);
}

export { Label };
