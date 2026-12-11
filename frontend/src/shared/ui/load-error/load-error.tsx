import { useEffect } from 'react';
import { cn } from '@/lib/cn';
import { AlertCircle, RefreshCw } from '@/shared/icons';
import { notify } from '@/shared/notify';
import { Alert, AlertDescription, AlertTitle } from '../alert';
import { Button } from '../button';
import { UI_MESSAGES } from '../ui-messages.const';

export interface LoadErrorProps {
	mode: 'page' | 'inline' | 'toast' | 'silent';
	title?: string;
	message?: string;
	onRetry?: () => void;
	retryLabel?: string;
	className?: string;
}

export function LoadError({
	mode,
	title = UI_MESSAGES.loadError.defaultTitle,
	message = UI_MESSAGES.loadError.defaultMessage,
	onRetry,
	retryLabel = UI_MESSAGES.common.retry,
	className,
}: LoadErrorProps) {
	useEffect(() => {
		if (mode === 'toast') {
			notify.error(message);
		} else if (mode === 'silent') {
			console.error('[LoadError]', title, message);
		}
	}, [mode, title, message]);

	if (mode === 'toast' || mode === 'silent') {
		return null;
	}

	if (mode === 'inline') {
		return (
			<Alert variant="destructive" className={cn('bg-surface', className)}>
				<AlertCircle className="h-4 w-4" aria-hidden="true" />
				<AlertTitle>{title}</AlertTitle>
				<AlertDescription className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
					<span>{message}</span>
					{onRetry && (
						<Button
							type="button"
							variant="outline"
							size="sm"
							onClick={onRetry}
							className="shrink-0"
						>
							<RefreshCw className="mr-1.5 h-3.5 w-3.5" aria-hidden="true" />
							{retryLabel}
						</Button>
					)}
				</AlertDescription>
			</Alert>
		);
	}

	return (
		<div
			role="alert"
			className={cn(
				'flex min-h-[320px] w-full flex-col items-center justify-center px-4 py-12 text-center',
				className,
			)}
		>
			<div className="mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-danger-subtle text-danger">
				<AlertCircle className="h-6 w-6" aria-hidden="true" />
			</div>
			<h2 className="text-lg font-semibold text-text-primary">{title}</h2>
			<p className="mt-1.5 max-w-md text-sm text-text-secondary">{message}</p>
			{onRetry && (
				<Button
					type="button"
					onClick={onRetry}
					className="mt-5 bg-brand text-brand-foreground hover:bg-brand-hover"
				>
					<RefreshCw className="mr-2 h-4 w-4" aria-hidden="true" />
					{retryLabel}
				</Button>
			)}
		</div>
	);
}
