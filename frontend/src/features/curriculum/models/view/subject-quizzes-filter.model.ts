import type { QuizDifficulty } from '@/shared/types/enums';
import type { SubjectQuizzesRequest } from '../request/subject-list.request';
import { parsePositiveInt } from './subjects-filter.model';

export type SubjectQuizSort = 'newest' | 'popular' | 'rating';

export interface SubjectQuizzesFilterState {
	search: string;
	topicId?: number;
	difficulty?: QuizDifficulty;
	sort: SubjectQuizSort;
	page: number;
	pageSize: number;
}

const DEFAULT_PAGE_SIZE = 12;

function parseDifficulty(value: string | null): QuizDifficulty | undefined {
	return value === 'Beginner' || value === 'Intermediate' || value === 'Advanced'
		? value
		: undefined;
}

function parseSort(value: string | null): SubjectQuizSort {
	return value === 'popular' || value === 'rating' ? value : 'newest';
}

export function parseSubjectQuizzesFilter(params: URLSearchParams): SubjectQuizzesFilterState {
	return {
		search: params.get('search') ?? '',
		topicId: parsePositiveInt(params.get('topicId')),
		difficulty: parseDifficulty(params.get('difficulty')),
		sort: parseSort(params.get('sort')),
		page: parsePositiveInt(params.get('page')) ?? 1,
		pageSize: parsePositiveInt(params.get('pageSize')) ?? DEFAULT_PAGE_SIZE,
	};
}

export function toSubjectQuizzesSearchParams(filter: SubjectQuizzesFilterState): URLSearchParams {
	const next = new URLSearchParams();
	if (filter.search.trim()) next.set('search', filter.search.trim());
	if (filter.topicId) next.set('topicId', String(filter.topicId));
	if (filter.difficulty) next.set('difficulty', filter.difficulty);
	if (filter.sort !== 'newest') next.set('sort', filter.sort);
	if (filter.page > 1) next.set('page', String(filter.page));
	if (filter.pageSize !== DEFAULT_PAGE_SIZE) next.set('pageSize', String(filter.pageSize));
	return next;
}

export function toSubjectQuizzesRequest(filter: SubjectQuizzesFilterState): SubjectQuizzesRequest {
	return {
		search: filter.search.trim() || undefined,
		topicId: filter.topicId,
		difficulty: filter.difficulty,
		isPublic: true,
		sortBy:
			filter.sort === 'popular'
				? 'completions'
				: filter.sort === 'rating'
					? 'rating'
					: 'createdAt',
		isDescending: true,
		page: filter.page,
		pageSize: filter.pageSize,
	};
}

export function isSubjectQuizzesNarrowing(filter: SubjectQuizzesFilterState): boolean {
	return (
		filter.search.trim().length > 0 ||
		filter.topicId !== undefined ||
		filter.difficulty !== undefined
	);
}
