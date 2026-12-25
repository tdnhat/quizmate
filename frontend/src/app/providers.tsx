import * as React from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Toaster } from 'react-hot-toast';
import { Outlet, useNavigate } from 'react-router-dom';
import { APP_ROUTES } from '@/config/routes';
import { registerUnauthorizedHandler } from '@/shared/api/http-client';
import { clearAccessToken, subscribeToOtherSessions } from '@/shared/auth/token-storage';
import { LoadError } from '@/shared/ui';

function createQueryClient() {
	return new QueryClient({
		defaultOptions: {
			queries: {
				staleTime: 30_000,
				refetchOnWindowFocus: false,
				retry: 1,
			},
		},
	});
}

function SessionSync() {
	const navigate = useNavigate();

	React.useEffect(() => {
		registerUnauthorizedHandler(() => {
			clearAccessToken();
			navigate(APP_ROUTES.login, { replace: true });
		});
		return subscribeToOtherSessions(() => {
			window.location.reload();
		});
	}, [navigate]);

	return null;
}

export function RootProviders() {
	const [queryClient] = React.useState(createQueryClient);

	return (
		<QueryClientProvider client={queryClient}>
			<SessionSync />
			<Outlet />
			<Toaster
				position="top-right"
				toastOptions={{
					duration: 3500,
					style: {
						borderRadius: '12px',
						border: '1px solid var(--border-subtle)',
						background: 'var(--surface-default)',
						color: 'var(--text-default)',
						fontSize: '14px',
					},
				}}
			/>
		</QueryClientProvider>
	);
}

export function AppRouteError() {
	return (
		<div className="flex min-h-dvh items-center justify-center p-6">
			<LoadError
				kind="network"
				title="Đã xảy ra sự cố khi tải trang"
				description="Vui lòng tải lại trang hoặc quay về trang chủ."
				onRetry={() => window.location.reload()}
			/>
		</div>
	);
}
