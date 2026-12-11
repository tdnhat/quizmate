import type { ListQuizzesRequest } from '@/features/quizzes';
import type { QuizDifficulty } from '@/shared/types/enums';

export type CategoryQuizSort = 'newest' | 'popular' | 'rating';

export interface CategoryQuizzesFilterState {
	search: string;
	difficulty?: QuizDifficulty;
	sort: CategoryQuizSort;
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

function parseSort(value: string | null): CategoryQuizSort {
	if (value === 'popular' || value === 'rating') return value;
	return 'newest';
}

function parsePositiveInt(value: string | null, fallback: number): number {
	if (!value || !/^[1-9]\d*$/.test(value)) return fallback;
	const parsed = Number(value);
	return parsed <= 2_147_483_647 ? parsed : fallback;
}

export function parseCategoryQuizzesFilter(params: URLSearchParams): CategoryQuizzesFilterState {
	return {
		search: params.get('search') ?? '',
		difficulty: parseDifficulty(params.get('difficulty')),
		sort: parseSort(params.get('sort')),
		page: parsePositiveInt(params.get('page'), 1),
		pageSize: parsePositiveInt(params.get('pageSize'), DEFAULT_PAGE_SIZE),
	};
}

export function toCategoryQuizzesSearchParams(
	filter: CategoryQuizzesFilterState,
): URLSearchParams {
	const next = new URLSearchParams();
	if (filter.search.trim()) next.set('search', filter.search.trim());
	if (filter.difficulty) next.set('difficulty', filter.difficulty);
	if (filter.sort !== 'newest') next.set('sort', filter.sort);
	if (filter.page > 1) next.set('page', String(filter.page));
	if (filter.pageSize !== DEFAULT_PAGE_SIZE) next.set('pageSize', String(filter.pageSize));
	return next;
}

export function toCategoryQuizzesRequest(
	filter: CategoryQuizzesFilterState,
): Omit<ListQuizzesRequest, 'categorySlug'> {
	const sortBy =
		filter.sort === 'popular'
			? 'completions'
			: filter.sort === 'rating'
				? 'rating'
				: 'createdAt';

	return {
		search: filter.search.trim() || undefined,
		difficulty: filter.difficulty,
		isPublic: true,
		sortBy,
		isDescending: true,
		page: filter.page,
		pageSize: filter.pageSize,
	};
}

export function isCategoryQuizzesNarrowing(filter: CategoryQuizzesFilterState): boolean {
	return filter.search.trim().length > 0 || filter.difficulty !== undefined;
}
