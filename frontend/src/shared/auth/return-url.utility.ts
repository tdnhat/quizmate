import { APP_ROUTES } from '@/config/app-routes';

export function toSafeRelativePath(candidate: string | null | undefined): string | null {
	if (!candidate) return null;
	const trimmed = candidate.trim();
	if (
		!trimmed.startsWith('/') ||
		trimmed.startsWith('//') ||
		trimmed.includes('\\') ||
		/[\r\n\t]/.test(trimmed)
	) {
		return null;
	}
	const path = trimmed.split(/[?#]/)[0].toLowerCase().replace(/\/+$/, '');
	if (path === APP_ROUTES.login || path === APP_ROUTES.register) return null;
	return trimmed;
}

export function resolveReturnUrl(searchParams: URLSearchParams, stateFrom?: string | null): string {
	const safeState = toSafeRelativePath(stateFrom);
	if (safeState) return safeState;

	const rawReturnUrl = searchParams.get('returnUrl');
	const safeReturnUrl = toSafeRelativePath(rawReturnUrl);
	if (safeReturnUrl) return safeReturnUrl;

	const joinCode = searchParams.get('joinCode');
	if (joinCode && joinCode.trim()) {
		return APP_ROUTES.joinSession(encodeURIComponent(joinCode.trim()));
	}

	return APP_ROUTES.home;
}
