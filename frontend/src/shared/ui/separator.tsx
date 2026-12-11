import * as React from 'react';
import { Divider } from '@astryxdesign/core/Divider';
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
				orientation === 'horizontal' ? 'w-full' : 'h-full',
				className,
			)}
			{...props}
		/>
	);
}

export { Separator };
