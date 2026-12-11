import { Navigate, Outlet } from 'react-router-dom';
import { APP_ROUTES } from '@/config/app-routes';
import { PageLoader } from '@/shared/ui/page-loader';
import { useSession } from './use-session';

export function RequireGuest() {
	const { isAuthenticated, isLoading } = useSession();

	if (isLoading) {
		return (
			<div className="flex min-h-screen items-center justify-center">
				<PageLoader />
			</div>
		);
	}

	if (isAuthenticated) {
		return <Navigate to={APP_ROUTES.home} replace />;
	}

	return <Outlet />;
}
