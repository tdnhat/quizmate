import { useEffect } from 'react';
import { APP_ROUTES } from '@/config/app-routes';
import { cn } from '@/lib/cn';
import { AlertCircle, RefreshCw, ShieldAlert } from '@/shared/icons';
import { notify } from '@/shared/notify';
import { Alert, AlertDescription, AlertTitle } from '../alert';
import { Button } from '../button';
import { EmptyState } from '../empty-state';
import { FeedbackPanel } from '../feedback-panel';
import { UI_MESSAGES } from '../ui-messages.const';

export interface LoadErrorProps {
	heading?: 'h1' | 'h2';
	mode: 'page' | 'inline' | 'toast' | 'silent';
	title?: string;
	message?: string;
	onRetry?: () => void;
	retryLabel?: string;
	className?: string;
}

export function LoadError({
	mode,
	heading,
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
			<Alert className={cn('border-border-default bg-surface-muted text-text-default', className)}>
				<AlertCircle className="size-5 text-feedback-critical" aria-hidden="true" />
				<AlertTitle className="font-semibold tracking-normal">{title}</AlertTitle>
				<AlertDescription className="flex flex-wrap items-center justify-between gap-3">
					<span className="min-w-0 flex-1 basis-48 leading-relaxed wrap-anywhere text-text-subtle">{message}</span>
					{onRetry && (
						<Button
							type="button"
							variant="outline"
							size="sm"
							onClick={onRetry}
							className="min-h-11"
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
		<FeedbackPanel
			icon={AlertCircle}
			danger
			focusHeading
			heading={heading ?? 'h1'}
			title={title}
			description={message}
			className={className}
		>
			{onRetry && (
				<Button type="button" onClick={onRetry} className="min-h-11">
					<RefreshCw className="size-4" aria-hidden="true" />
					{retryLabel}
				</Button>
			)}
		</FeedbackPanel>
	);
}

interface DetailErrorProps {
	failure: 'not-found' | 'forbidden' | { message: string };
	missing: { title: string; description: string; action: { label: string; to: string } };
	onRetry: () => void;
	layout?: 'page' | 'panel';
}

export function DetailError({ failure, missing, onRetry, layout = 'page' }: DetailErrorProps) {
	if (failure === 'forbidden') {
		return (
			<EmptyState
				variant="not-found"
				layout={layout}
				icon={ShieldAlert}
				title={UI_MESSAGES.forbidden.title}
				description={UI_MESSAGES.forbidden.message}
				action={{ label: UI_MESSAGES.common.goHome, to: APP_ROUTES.home }}
			/>
		);
	}
	if (failure === 'not-found') {
		return (
			<EmptyState
				variant="not-found"
				layout={layout}
				title={layout === 'page' ? UI_MESSAGES.notFound.title : missing.title}
				description={missing.description}
				action={missing.action}
			/>
		);
	}
	return (
		<LoadError
			mode="page"
			heading={layout === 'page' ? 'h1' : 'h2'}
			message={failure.message}
			onRetry={onRetry}
		/>
	);
}
