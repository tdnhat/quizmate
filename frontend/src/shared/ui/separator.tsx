import * as React from 'react';
import { Separator as Divider } from '@ui-sdk/react/separator';
import { cn } from '@/lib/cn';

type SeparatorProps = React.ComponentProps<'div'> & {
	orientation?: 'horizontal' | 'vertical';
	decorative?: boolean;
};

function Separator({
	className,
	orientation = 'horizontal',
	decorative = true,
	...props
}: SeparatorProps) {
	return (
		<Divider
			data-slot="separator-root"
			orientation={orientation}
			aria-hidden={decorative || undefined}
			className={cn(
				'bg-border-default shrink-0',
				orientation === 'horizontal' ? 'h-px w-full' : 'w-px h-full',
				className,
			)}
			{...props}
		/>
	);
}

export { Separator };
