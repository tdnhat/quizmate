import type { CategoryListFilterRequest } from '../request/category-list-filter.request';

export interface CategoryFilterState {
	search: string;
	isActive?: boolean;
	isFeatured?: boolean;
	parentCategoryId?: number;
	page: number;
	pageSize: number;
}

const DEFAULT_PAGE_SIZE = 15;

function parseBooleanParam(value: string | null): boolean | undefined {
	if (value === 'true') return true;
	if (value === 'false') return false;
	return undefined;
}

function parsePositiveInt(value: string | null, fallback?: number): number | undefined {
	if (!value || !/^[1-9]\d*$/.test(value)) return fallback;
	const parsed = Number(value);
	return parsed <= 2_147_483_647 ? parsed : fallback;
}

export function parseCategoryFilterFromSearchParams(
	params: URLSearchParams,
): CategoryFilterState {
	return {
		search: params.get('search') ?? '',
		isActive: parseBooleanParam(params.get('isActive')),
		isFeatured: parseBooleanParam(params.get('isFeatured')),
		parentCategoryId: parsePositiveInt(params.get('parentCategoryId')),
		page: parsePositiveInt(params.get('page'), 1) ?? 1,
		pageSize: parsePositiveInt(params.get('pageSize'), DEFAULT_PAGE_SIZE) ?? DEFAULT_PAGE_SIZE,
	};
}

export function toCategorySearchParams(filter: CategoryFilterState): URLSearchParams {
	const next = new URLSearchParams();
	if (filter.search.trim()) next.set('search', filter.search.trim());
	if (filter.isActive !== undefined) next.set('isActive', String(filter.isActive));
	if (filter.isFeatured !== undefined) next.set('isFeatured', String(filter.isFeatured));
	if (filter.parentCategoryId !== undefined) {
		next.set('parentCategoryId', String(filter.parentCategoryId));
	}
	if (filter.page > 1) next.set('page', String(filter.page));
	if (filter.pageSize !== DEFAULT_PAGE_SIZE) next.set('pageSize', String(filter.pageSize));
	return next;
}

export function toCategoryFilterRequest(filter: CategoryFilterState): CategoryListFilterRequest {
	return {
		search: filter.search.trim() || undefined,
		isActive: filter.isActive,
		isFeatured: filter.isFeatured,
		parentCategoryId: filter.parentCategoryId,
		page: filter.page,
		pageSize: filter.pageSize,
	};
}

export function isCategoryFilterNarrowing(filter: CategoryFilterState): boolean {
	return (
		filter.search.trim().length > 0 ||
		filter.isActive !== undefined ||
		filter.isFeatured !== undefined ||
		filter.parentCategoryId !== undefined
	);
}

export function countActiveCategoryFilters(filter: CategoryFilterState): number {
	let count = 0;
	if (filter.isActive !== undefined) count += 1;
	if (filter.isFeatured !== undefined) count += 1;
	if (filter.parentCategoryId !== undefined) count += 1;
	return count;
}
