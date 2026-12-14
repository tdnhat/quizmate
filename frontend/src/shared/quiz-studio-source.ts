import { APP_ROUTES } from '@/config/app-routes';

export function studioSource(state: unknown, admin: boolean) {
	const source = state && typeof state === 'object' ? state : {};
	const fromAdmin = admin && 'studioSource' in source && source.studioSource === APP_ROUTES.adminQuizzes;
	const path = fromAdmin ? APP_ROUTES.adminQuizzes : APP_ROUTES.library;
	const search = 'studioSource' in source && source.studioSource === path &&
		'sourceSearch' in source && typeof source.sourceSearch === 'string'
		? new URLSearchParams(source.sourceSearch).toString()
		: '';
	return { fromAdmin, path, to: search ? path + '?' + search : path };
}
