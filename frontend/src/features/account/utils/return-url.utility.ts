import { APP_ROUTES } from '@/config/app-routes';

export function toSafeRelativePath(candidate: string | null | undefined): string | null {
	if (!candidate) return null;
	const trimmed = candidate.trim();
	if (!trimmed.startsWith('/') || trimmed.startsWith('//')) {
		return null;
	}
	return trimmed;
}

export function resolveReturnUrl(
	searchParams: URLSearchParams,
	stateFrom?: string | null,
): string {
	const safeState = toSafeRelativePath(stateFrom);
	if (safeState) return safeState;

	const rawReturnUrl = searchParams.get('returnUrl');
	if (rawReturnUrl) {
		try {
			const decoded = decodeURIComponent(rawReturnUrl);
			const safe = toSafeRelativePath(decoded);
			if (safe) return safe;
		} catch {
			// Ignore malformed URI components
		}
	}

	const joinCode = searchParams.get('joinCode');
	if (joinCode && joinCode.trim()) {
		return APP_ROUTES.joinSession(encodeURIComponent(joinCode.trim()));
	}

	return APP_ROUTES.home;
}
