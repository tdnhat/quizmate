import type { ListQuizzesRequest } from '@/features/quizzes';

export const libraryKeys = {
	all: ['library'] as const,
	mine: (filter: ListQuizzesRequest) => [...libraryKeys.all, 'mine', filter] as const,
	saved: (page: number) => [...libraryKeys.all, 'saved', page] as const,
	savedStatus: (quizId: number) => [...libraryKeys.all, 'saved-status', quizId] as const,
	results: (page: number) => [...libraryKeys.all, 'results', page] as const,
	sessions: (page: number) => [...libraryKeys.all, 'sessions', page] as const,
};
