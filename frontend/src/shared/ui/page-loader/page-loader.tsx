import { cn } from '@/lib/cn';
import { Loader2 } from '@/shared/icons';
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
			className={cn(
				'flex min-h-[240px] w-full items-center justify-center gap-2 text-sm text-text-muted',
				className,
			)}
		>
			<Loader2 className="h-5 w-5 animate-spin text-brand" aria-hidden="true" />
			<span>{label}</span>
		</div>
	);
}
