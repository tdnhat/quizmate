import { useState } from 'react';
import { Theme } from '@astryxdesign/core/theme';
import { neutralTheme } from '@astryxdesign/theme-neutral/built';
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

	return (
		<AppErrorBoundary>
			<Theme theme={neutralTheme} mode={themePreference}>
				<QueryClientProvider client={queryClient}>
					<RouterProvider router={router} />
					<AppToaster />
				</QueryClientProvider>
			</Theme>
		</AppErrorBoundary>
	);
}

export default App;
