import { Avatar as Root, AvatarImage as Image, AvatarFallback } from '@ui-sdk/react/avatar';
import { cn } from '@/lib/cn';

export function Avatar({ className, ...props }: React.ComponentProps<typeof Root>) {
	return (
		<Root
			className={cn(
				'inline-flex size-9 shrink-0 items-center justify-center overflow-hidden rounded-full bg-brand-subtle text-sm font-semibold text-brand',
				className,
			)}
			{...props}
		/>
	);
}
export function AvatarImage({ className, ...props }: React.ComponentProps<typeof Image>) {
	return <Image className={cn('size-full object-cover', className)} {...props} />;
}
export { AvatarFallback };
