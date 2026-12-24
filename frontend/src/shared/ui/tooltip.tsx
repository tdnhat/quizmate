import * as SDK from '@ui-sdk/react/tooltip';
import { cn } from '@/lib/cn';

export const Tooltip = SDK.Tooltip;
export function TooltipTrigger({ children }: { asChild?: boolean; children: React.ReactElement }) {
	return <SDK.TooltipTrigger render={children} />;
}
export function TooltipContent({
	className,
	...props
}: React.ComponentProps<typeof SDK.TooltipContent>) {
	return (
		<SDK.TooltipContent
			sideOffset={6}
			className={cn(
				'z-50 max-w-[min(100vw-1rem,var(--available-width))] rounded-(--radius-overlay) text-sm shadow-overlay bg-foreground px-3 py-1.5 text-background',
				className,
			)}
			{...props}
		/>
	);
}
