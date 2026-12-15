import type { ListAllResultsRequest } from '../models/request/list-all-results.request';
import type { ListQuizzesRequest } from '../models/request/quiz-list-filter.request';

export const quizzesKeys = {
	all: ['quizzes'] as const,
	lists: () => [...quizzesKeys.all, 'list'] as const,
	list: (filter: ListQuizzesRequest) => [...quizzesKeys.lists(), filter] as const,
	detail: (id: number) => [...quizzesKeys.all, 'detail', id] as const,
	practice: (id: number, publishedId: string) =>
		[...quizzesKeys.detail(id), 'practice', publishedId] as const,
	management: (user: number, filter: ListQuizzesRequest) =>
		[...quizzesKeys.lists(), 'admin', user, filter] as const,
	allResults: (user: number, filter: ListAllResultsRequest) =>
		[...quizzesKeys.results(), 'admin', user, filter] as const,
	results: () => [...quizzesKeys.all, 'result'] as const,
	result: (id: number) => [...quizzesKeys.results(), id] as const,
};
