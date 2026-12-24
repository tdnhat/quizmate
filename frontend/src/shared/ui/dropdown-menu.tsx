import * as SDK from '@ui-sdk/react/menu';
import { cn } from '@/lib/cn';

export const DropdownMenu = SDK.Menu;
export function DropdownMenuTrigger({
	children,
}: {
	asChild?: boolean;
	children: React.ReactElement;
}) {
	return <SDK.MenuTrigger render={children} />;
}
export function DropdownMenuContent({
	className,
	...props
}: React.ComponentProps<typeof SDK.MenuContent>) {
	return (
		<SDK.MenuContent
			sideOffset={6}
			className={cn(
				'z-50 max-w-[min(100vw-1rem,var(--available-width))] rounded-(--radius-overlay) text-sm shadow-overlay focus-visible:outline-2 focus-visible:outline-ring max-h-(--available-height) overflow-auto border bg-surface text-text-primary min-w-40 p-1',
				className,
			)}
			{...props}
		/>
	);
}
export const DropdownMenuSeparator = ({
	className,
	...props
}: React.ComponentProps<typeof SDK.MenuSeparator>) => (
	<SDK.MenuSeparator className={cn('my-1 h-px bg-border-default', className)} {...props} />
);
export function DropdownMenuItem({
	className,
	...props
}: React.ComponentProps<typeof SDK.MenuItem>) {
	return (
		<SDK.MenuItem
			className={cn(
				'flex min-h-9 cursor-pointer items-center rounded-md px-2 py-1.5 data-highlighted:bg-surface-muted data-highlighted:ring-2 data-highlighted:ring-inset data-highlighted:ring-ring data-disabled:pointer-events-none data-disabled:opacity-50',
				className,
			)}
			{...props}
		/>
	);
}
