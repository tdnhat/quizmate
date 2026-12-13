import { useLayoutEffect, useState } from 'react';
import { QueryClientProvider } from '@tanstack/react-query';
import { RouterProvider } from 'react-router-dom';
import { AppToaster } from '@/shared/notify';
import { useThemePreference } from '@/shared/theme';
import { AppErrorBoundary } from './app-error-boundary';
import { createQueryClient } from './query-client';
import { router } from './router';

export function App() {
	const [queryClient] = useState(() => createQueryClient());
	const [themePreference] = useThemePreference();

	useLayoutEffect(() => {
		const root = document.documentElement;
		if (themePreference === 'system') root.removeAttribute('data-theme');
		else root.dataset.theme = themePreference;
	}, [themePreference]);

	return (
		<AppErrorBoundary>
			<QueryClientProvider client={queryClient}>
				<RouterProvider router={router} />
				<AppToaster />
			</QueryClientProvider>
		</AppErrorBoundary>
	);
}

export default App;
