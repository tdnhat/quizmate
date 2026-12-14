import { libraryKey } from '@/shared/api/library-key';
import type { ListQuizzesRequest } from '@/features/quizzes';

export const libraryKeys = {
	all: libraryKey,
	mine: (filter: ListQuizzesRequest) => [...libraryKeys.all, 'mine', filter] as const,
	saved: (page: number, pageSize: number) => [...libraryKeys.all, 'saved', page, pageSize] as const,
	savedStatus: (quizId: number) => [...libraryKeys.all, 'saved-status', quizId] as const,
	results: (page: number, pageSize: number) => [...libraryKeys.all, 'results', page, pageSize] as const,
	sessions: () => [...libraryKeys.all, 'sessions'] as const,
};
