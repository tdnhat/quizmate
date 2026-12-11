import type { PagingParams } from '@/shared/types/paging';

const DEFAULT_PAGE = 1;
const DEFAULT_PAGE_SIZE = 10;
const MAX_PAGE_SIZE = 100;

export function normalizePagingParams(params: PagingParams = {}): Required<PagingParams> {
	const page = params.page && params.page >= 1 ? Math.floor(params.page) : DEFAULT_PAGE;
	const rawSize = params.pageSize ?? DEFAULT_PAGE_SIZE;
	const pageSize = Math.min(MAX_PAGE_SIZE, Math.max(1, Math.floor(rawSize)));
	return { page, pageSize };
}
