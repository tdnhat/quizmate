import type { ListSubjectsRequest } from '../request/subject-list.request';

export interface SubjectsFilterState {
	search: string;
	curriculumId?: number;
	gradeId?: number;
	page: number;
	pageSize: number;
}

export const SUBJECTS_PAGE_SIZE = 12;

export function parsePositiveInt(value: string | null): number | undefined {
	if (!value || !/^[1-9]\d*$/.test(value)) return undefined;
	const parsed = Number(value);
	return parsed <= 2_147_483_647 ? parsed : undefined;
}

export function parseSubjectsFilter(params: URLSearchParams): SubjectsFilterState {
	const curriculumId = parsePositiveInt(params.get('curriculumId'));
	return {
		search: params.get('search') ?? '',
		curriculumId,
		gradeId: curriculumId ? parsePositiveInt(params.get('gradeId')) : undefined,
		page: parsePositiveInt(params.get('page')) ?? 1,
		pageSize: parsePositiveInt(params.get('pageSize')) ?? SUBJECTS_PAGE_SIZE,
	};
}

export function toSubjectsSearchParams(filter: SubjectsFilterState): URLSearchParams {
	const next = new URLSearchParams();
	if (filter.search.trim()) next.set('search', filter.search.trim());
	if (filter.curriculumId) next.set('curriculumId', String(filter.curriculumId));
	if (filter.curriculumId && filter.gradeId) next.set('gradeId', String(filter.gradeId));
	if (filter.page > 1) next.set('page', String(filter.page));
	if (filter.pageSize !== SUBJECTS_PAGE_SIZE) next.set('pageSize', String(filter.pageSize));
	return next;
}

export function toListSubjectsRequest(filter: SubjectsFilterState): ListSubjectsRequest {
	return {
		search: filter.search.trim() || undefined,
		curriculumId: filter.curriculumId,
		gradeId: filter.gradeId,
		page: filter.page,
		pageSize: filter.pageSize,
	};
}

export function isSubjectsFilterNarrowing(filter: SubjectsFilterState): boolean {
	return (
		filter.search.trim().length > 0 ||
		filter.curriculumId !== undefined ||
		filter.gradeId !== undefined
	);
}
