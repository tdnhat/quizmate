import { Navigate, Outlet } from 'react-router-dom';
import { APP_ROUTES } from '@/config/app-routes';
import type { UserRole } from '@/shared/types/enums';
import { PageLoader } from '@/shared/ui/page-loader';
import { hasRole } from './permissions';
import { useSession } from './use-session';

export interface RequireRoleProps {
	role: UserRole;
}

export function RequireRole({ role }: RequireRoleProps) {
	const { user, isLoading } = useSession();

	if (isLoading) {
		return (
			<div className="flex min-h-screen items-center justify-center">
				<PageLoader />
			</div>
		);
	}

	if (!hasRole(user, role)) {
		return <Navigate to={APP_ROUTES.forbidden} replace />;
	}

	return <Outlet />;
}
