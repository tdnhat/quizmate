import { useAccountUpdates } from './use-account-updates';
import { useDevelopmentMode } from '@/shared/hooks/use-development-mode';
import { registerUnauthorizedHandler } from '@/shared/api/http-client';
import { useSession } from '@/shared/auth/use-session';
import { useEffect } from 'react';
import { Navigate, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { APP_ROUTES } from '@/config/app-routes';

function UnauthorizedBridge() {
	const { clearSession } = useSession();
	const navigate = useNavigate();
	const location = useLocation();

	useEffect(() => {
		registerUnauthorizedHandler(() => {
			clearSession();
			if (location.pathname === APP_ROUTES.completeUpgrade) return;
			const returnUrl = encodeURIComponent(`${location.pathname}${location.search}`);
			navigate(`${APP_ROUTES.login}?returnUrl=${returnUrl}`, { replace: true });
		});
	}, [clearSession, navigate, location.pathname, location.search]);

	return null;
}

export function RootProviders() {
	useAccountUpdates();
	return (
		<>
			<UnauthorizedBridge />
			<Outlet />
		</>
	);
}

export function RequireDevelopmentMode() {
	const { user } = useSession();
	const [enabled] = useDevelopmentMode(user?.id);
	return enabled ? <Outlet /> : <Navigate to={APP_ROUTES.settings} replace />;
}
