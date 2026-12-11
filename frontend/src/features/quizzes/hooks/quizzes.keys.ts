import type { ListQuizzesRequest } from '../models/request/quiz-list-filter.request';

export const quizzesKeys = {
	all: ['quizzes'] as const,
	lists: () => [...quizzesKeys.all, 'list'] as const,
	list: (filter: ListQuizzesRequest) => [...quizzesKeys.lists(), filter] as const,
	detail: (slug: string) => [...quizzesKeys.all, 'detail', slug] as const,
	results: () => [...quizzesKeys.all, 'result'] as const,
	result: (id: number) => [...quizzesKeys.results(), id] as const,
};
