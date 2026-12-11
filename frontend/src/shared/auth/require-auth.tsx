import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { APP_ROUTES } from '@/config/app-routes';
import { PageLoader } from '@/shared/ui/page-loader';
import { useSession } from './use-session';

export function RequireAuth() {
	const { isAuthenticated, isLoading } = useSession();
	const location = useLocation();

	if (isLoading) {
		return (
			<div className="flex min-h-screen items-center justify-center">
				<PageLoader />
			</div>
		);
	}

	if (!isAuthenticated) {
		const returnUrl = encodeURIComponent(`${location.pathname}${location.search}`);
		return <Navigate to={`${APP_ROUTES.login}?returnUrl=${returnUrl}`} replace />;
	}

	return <Outlet />;
}
