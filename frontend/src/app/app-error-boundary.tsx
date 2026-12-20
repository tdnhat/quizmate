import { Component, type ErrorInfo, type ReactNode } from 'react';
import { LoadError } from '@/shared/ui/load-error';
import { UI_MESSAGES } from '@/shared/ui/ui-messages.const';

const CHUNK_RELOAD_KEY = 'quizmate:chunk-reload';

function isChunkLoadError(error: Error): boolean {
	const msg = error.message || '';
	return (
		msg.includes('Failed to fetch dynamically imported module') ||
		msg.includes('Importing a module script failed') ||
		error.name === 'ChunkLoadError'
	);
}

export interface AppErrorBoundaryProps {
	children: ReactNode;
	fallbackMode?: 'page' | 'toast';
}

interface AppErrorBoundaryState {
	hasError: boolean;
}

export function AppLoadError({ mode = 'page' }: { mode?: 'page' | 'toast' }) {
	return (
		<LoadError
			mode={mode}
			heading="h1"
			title={UI_MESSAGES.crash.title}
			message={UI_MESSAGES.crash.message}
			retryLabel={UI_MESSAGES.crash.reload}
			onRetry={() => window.location.reload()}
		/>
	);
}

export class AppErrorBoundary extends Component<AppErrorBoundaryProps, AppErrorBoundaryState> {
	state: AppErrorBoundaryState = { hasError: false };

	static getDerivedStateFromError(): AppErrorBoundaryState {
		return { hasError: true };
	}

	componentDidCatch(error: Error, info: ErrorInfo) {
		console.error('[AppErrorBoundary]', error, info);

		if (isChunkLoadError(error)) {
			try {
				if (!window.sessionStorage.getItem(CHUNK_RELOAD_KEY)) {
					window.sessionStorage.setItem(CHUNK_RELOAD_KEY, '1');
					window.location.reload();
				}
			} catch {
				// Ignore storage errors
			}
		}
	}

	render() {
		if (this.state.hasError) {
			return <AppLoadError mode={this.props.fallbackMode} />;
		}
		return this.props.children;
	}
}
