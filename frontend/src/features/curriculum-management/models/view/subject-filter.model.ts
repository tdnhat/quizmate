import type { ListSubjectsRequest } from '@/features/curriculum';

/** Admin subject list filter. The backend lists active subjects unless `isActive=false`. */
export interface SubjectFilterState {
	search: string;
	curriculumId?: number;
	gradeId?: number;
	showInactive: boolean;
	isFeatured?: boolean;
	page: number;
	pageSize: number;
}

const DEFAULT_PAGE_SIZE = 15;

function parseBooleanParam(value: string | null): boolean | undefined {
	if (value === 'true') return true;
	if (value === 'false') return false;
	return undefined;
}

function parsePositiveInt(value: string | null): number | undefined {
	if (!value || !/^[1-9]\d*$/.test(value)) return undefined;
	const parsed = Number(value);
	return parsed <= 2_147_483_647 ? parsed : undefined;
}

export function parseSubjectFilterFromSearchParams(params: URLSearchParams): SubjectFilterState {
	const curriculumId = parsePositiveInt(params.get('curriculumId'));
	return {
		search: params.get('search') ?? '',
		curriculumId,
		gradeId: curriculumId ? parsePositiveInt(params.get('gradeId')) : undefined,
		showInactive: params.get('isActive') === 'false',
		isFeatured: parseBooleanParam(params.get('isFeatured')),
		page: parsePositiveInt(params.get('page')) ?? 1,
		pageSize: parsePositiveInt(params.get('pageSize')) ?? DEFAULT_PAGE_SIZE,
	};
}

export function toSubjectSearchParams(filter: SubjectFilterState): URLSearchParams {
	const next = new URLSearchParams();
	if (filter.search.trim()) next.set('search', filter.search.trim());
	if (filter.curriculumId) next.set('curriculumId', String(filter.curriculumId));
	if (filter.curriculumId && filter.gradeId) next.set('gradeId', String(filter.gradeId));
	if (filter.showInactive) next.set('isActive', 'false');
	if (filter.isFeatured !== undefined) next.set('isFeatured', String(filter.isFeatured));
	if (filter.page > 1) next.set('page', String(filter.page));
	if (filter.pageSize !== DEFAULT_PAGE_SIZE) next.set('pageSize', String(filter.pageSize));
	return next;
}

export function toSubjectListRequest(filter: SubjectFilterState): ListSubjectsRequest {
	return {
		search: filter.search.trim() || undefined,
		curriculumId: filter.curriculumId,
		gradeId: filter.gradeId,
		isActive: filter.showInactive ? false : undefined,
		isFeatured: filter.isFeatured,
		page: filter.page,
		pageSize: filter.pageSize,
	};
}

export function countActiveSubjectFilters(filter: SubjectFilterState): number {
	return [
		filter.curriculumId !== undefined,
		filter.gradeId !== undefined,
		filter.showInactive,
		filter.isFeatured !== undefined,
	].filter(Boolean).length;
}

export function isSubjectFilterNarrowing(filter: SubjectFilterState): boolean {
	return filter.search.trim().length > 0 || countActiveSubjectFilters(filter) > 0;
}
