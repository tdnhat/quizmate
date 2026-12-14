import { parseEntityId } from '@/lib/entity-id';

export const LIST_PAGE_SIZES = [20, 50, 100];

export function listPaging(params: URLSearchParams, pageKey = 'page') {
	const size = parseEntityId(params.get('pageSize') ?? undefined);
	const pageSize = size && LIST_PAGE_SIZES.includes(size) ? size : 20;
	const requested = parseEntityId(params.get(pageKey) ?? undefined);
	const page = requested && requested <= Math.floor(2147483647 / pageSize) ? requested : 1;
	return { page, pageSize };
}
