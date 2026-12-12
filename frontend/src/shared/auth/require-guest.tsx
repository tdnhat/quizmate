import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { resolveReturnUrl } from './return-url.utility';
import { PageLoader } from '@/shared/ui/page-loader';
import { useSession } from './use-session';

export function RequireGuest() {
	const location = useLocation();
	const { isAuthenticated, isLoading } = useSession();

	if (isLoading) {
		return (
			<div className="flex min-h-screen items-center justify-center">
				<PageLoader />
			</div>
		);
	}

	if (isAuthenticated) {
		const from = (location.state as { from?: string } | null)?.from;
		const target = resolveReturnUrl(new URLSearchParams(location.search), from);
		return <Navigate to={target} replace />;
	}

	return <Outlet />;
}
