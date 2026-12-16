import type { QuizDifficulty } from '@/shared/types/enums';
import type { ListQuizzesRequest } from '../request/quiz-list-filter.request';

export type QuizzesSortOption = 'newest' | 'popular' | 'rating';

export interface QuizzesFilterState {
	search: string;
	gradeId?: number;
	subjectSlug: string;
	difficulty?: QuizDifficulty;
	sort: QuizzesSortOption;
	page: number;
	pageSize: number;
}

const DEFAULT_PAGE_SIZE = 12;

function parseDifficulty(value: string | null): QuizDifficulty | undefined {
	if (value === 'Beginner' || value === 'Intermediate' || value === 'Advanced') {
		return value;
	}
	return undefined;
}

function parseSort(value: string | null): QuizzesSortOption {
	if (value === 'popular' || value === 'rating') return value;
	return 'newest';
}

function parsePositiveInt(value: string | null, fallback: number): number {
	if (!value || !/^[1-9]\d*$/.test(value)) return fallback;
	const parsed = Number(value);
	return parsed <= 2_147_483_647 ? parsed : fallback;
}

export function parseQuizzesFilter(params: URLSearchParams): QuizzesFilterState {
	return {
		search: params.get('search') ?? '',
		gradeId: parsePositiveInt(params.get('gradeId'), 0) || undefined,
		subjectSlug: params.get('subjectSlug') ?? '',
		difficulty: parseDifficulty(params.get('difficulty')),
		sort: parseSort(params.get('sort')),
		page: parsePositiveInt(params.get('page'), 1),
		pageSize: parsePositiveInt(params.get('pageSize'), DEFAULT_PAGE_SIZE),
	};
}

export function toQuizzesSearchParams(filter: QuizzesFilterState): URLSearchParams {
	const next = new URLSearchParams();
	if (filter.search.trim()) next.set('search', filter.search.trim());
	if (filter.gradeId) next.set('gradeId', String(filter.gradeId));
	if (filter.subjectSlug) next.set('subjectSlug', filter.subjectSlug);
	if (filter.difficulty) next.set('difficulty', filter.difficulty);
	if (filter.sort !== 'newest') next.set('sort', filter.sort);
	if (filter.page > 1) next.set('page', String(filter.page));
	if (filter.pageSize !== DEFAULT_PAGE_SIZE) next.set('pageSize', String(filter.pageSize));
	return next;
}

export function toQuizzesRequest(filter: QuizzesFilterState): ListQuizzesRequest {
	const sortBy =
		filter.sort === 'popular'
			? 'completions'
			: filter.sort === 'rating'
				? 'rating'
				: 'createdAt';

	return {
		search: filter.search.trim() || undefined,
		gradeId: filter.gradeId,
		subjectSlug: filter.subjectSlug || undefined,
		difficulty: filter.difficulty,
		isPublic: true,
		sortBy,
		isDescending: true,
		page: filter.page,
		pageSize: filter.pageSize,
	};
}

export function isQuizzesNarrowing(filter: QuizzesFilterState): boolean {
	return (
		filter.search.trim().length > 0 ||
		filter.gradeId !== undefined ||
		filter.subjectSlug.length > 0 ||
		filter.difficulty !== undefined
	);
}
