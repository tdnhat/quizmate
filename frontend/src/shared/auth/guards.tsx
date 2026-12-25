import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { APP_ROUTES } from '@/config/routes';
import type { AppRole } from '@/shared/constants/enums';
import { ShellSkeleton } from '@/shared/ui/system-states';
import { useSession } from './use-session';

export function RequireAuth() {
	const { isAuthenticated, isLoading } = useSession();
	const location = useLocation();

	if (isLoading) return <ShellSkeleton />;
	if (!isAuthenticated) {
		return <Navigate to={APP_ROUTES.login} state={{ from: location.pathname + location.search }} replace />;
	}
	return <Outlet />;
}

export function RequireGuest() {
	const { isAuthenticated, isLoading } = useSession();

	if (isLoading) return <ShellSkeleton />;
	if (isAuthenticated) return <Navigate to={APP_ROUTES.home} replace />;
	return <Outlet />;
}

export function RequireRole({ role }: { role: AppRole }) {
	const { isAuthenticated, isLoading, activeRole, availableRoles } = useSession();

	if (isLoading) return <ShellSkeleton />;
	if (!isAuthenticated) return <Navigate to={APP_ROUTES.login} replace />;
	if (role === 'Admin' && activeRole !== 'Admin') {
		return <Navigate to={APP_ROUTES.forbidden} replace />;
	}
	if (role !== 'Admin' && activeRole !== role && !availableRoles.includes(role)) {
		return <Navigate to={APP_ROUTES.forbidden} replace />;
	}
	return <Outlet />;
}
