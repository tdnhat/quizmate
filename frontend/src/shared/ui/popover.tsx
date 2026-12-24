import * as SDK from '@ui-sdk/react/popover';
import { cn } from '@/lib/cn';

export const Popover = SDK.Popover;
export function PopoverTrigger({ children }: { asChild?: boolean; children: React.ReactElement }) {
	return <SDK.PopoverTrigger render={children} />;
}
export function PopoverContent({
	className,
	...props
}: React.ComponentProps<typeof SDK.PopoverContent>) {
	return (
		<SDK.PopoverContent
			sideOffset={6}
			className={cn(
				'z-50 max-w-[min(100vw-1rem,var(--available-width))] rounded-(--radius-overlay) text-sm shadow-overlay focus-visible:outline-2 focus-visible:outline-ring max-h-(--available-height) overflow-auto border bg-surface text-text-primary p-4',
				className,
			)}
			{...props}
		/>
	);
}
