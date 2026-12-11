import { cn } from '@/lib/cn';
import { UI_MESSAGES } from '../ui-messages.const';

export interface PageLoaderProps {
	className?: string;
	label?: string;
}

export function PageLoader({ className, label = UI_MESSAGES.common.loading }: PageLoaderProps) {
	return (
		<div
			role="status"
			aria-label={label}
			className={cn('flex min-h-[240px] w-full items-center justify-center', className)}
		>
			<div className="flex flex-row gap-1.5">
				<div className="h-2.5 w-2.5 animate-bounce rounded-full bg-brand [animation-delay:-0.3s]" />
				<div className="h-2.5 w-2.5 animate-bounce rounded-full bg-brand [animation-delay:-0.15s]" />
				<div className="h-2.5 w-2.5 animate-bounce rounded-full bg-brand" />
			</div>
			<span className="sr-only">{label}</span>
		</div>
	);
}
