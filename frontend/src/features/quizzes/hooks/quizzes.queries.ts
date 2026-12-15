import { libraryKey } from '@/shared/api/library-key';
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { isApiError } from '@/shared/api/api-error';
import { isAdmin } from '@/shared/auth/permissions';
import { useSession } from '@/shared/auth/use-session';
import type { ListAllResultsRequest } from '../models/request/list-all-results.request';
import { notify } from '@/shared/notify';
import { quizzesApi } from '../api/quizzes.api';
import { TAKE_QUIZ_MESSAGES } from '../configurations/messages.const';
import type { ListQuizzesRequest } from '../models/request/quiz-list-filter.request';
import type { SubmitResultRequest } from '../models/request/submit-result.request';
import { quizzesKeys } from './quizzes.keys';

export function useQuizzesList(filter: ListQuizzesRequest) {
	return useQuery({
		meta: { skipGlobalError: true },
		queryKey: quizzesKeys.list(filter),
		queryFn: () => quizzesApi.list(filter),
		placeholderData: keepPreviousData,
	});
}

export function usePopularQuizzes() {
	return useQuizzesList({
		isPublic: true,
		sortBy: 'completions',
		isDescending: true,
		page: 1,
		pageSize: 6,
	});
}

export function useRecentQuizzes() {
	return useQuizzesList({
		isPublic: true,
		sortBy: 'createdAt',
		isDescending: true,
		page: 1,
		pageSize: 6,
	});
}

export function useQuizById(id: number | undefined, publishedId: string | null = null) {
	return useQuery({
		queryKey:
			publishedId === null
				? quizzesKeys.detail(id ?? 0)
				: quizzesKeys.practice(id ?? 0, publishedId),
		...(publishedId !== null
			? { gcTime: 0, staleTime: Infinity, refetchOnWindowFocus: false }
			: {
					retry: (count: number, error: unknown) =>
						count < 1 && !(isApiError(error) && [403, 404].includes(error.status)),
				}),
		queryFn: () => quizzesApi.getById(id!),
		meta: { skipGlobalError: true },
		enabled: Boolean(id && id > 0),
	});
}

export function useSubmitResultMutation() {
	const client = useQueryClient();
	return useMutation({
		mutationFn: (request: SubmitResultRequest) => quizzesApi.submitResult(request),
		onSuccess: () => {
			void client.invalidateQueries({ queryKey: libraryKey });
			void client.invalidateQueries({ queryKey: quizzesKeys.results(), refetchType: 'none' });
			notify.success(TAKE_QUIZ_MESSAGES.submittedToast);
		},
	});
}

export function useResultById(resultId: number | undefined) {
	const { user } = useSession();
	return useQuery({
		queryKey: [...quizzesKeys.result(resultId ?? 0), user?.id, user?.role],
		gcTime: 0,
		staleTime: 0,
		retry: false,
		queryFn: () => quizzesApi.getResultById(resultId!),
		enabled: Boolean(resultId && resultId > 0),
	});
}

export function useManagedQuizzes(filter: ListQuizzesRequest) {
	const { user } = useSession();
	return useQuery({
		refetchOnWindowFocus: 'always',
		meta: { skipGlobalError: true },
		queryKey: quizzesKeys.management(user?.id ?? 0, filter),
		queryFn: ({ signal }) => quizzesApi.management(filter, signal),
		enabled: isAdmin(user),
		retry: false,
		staleTime: 0,
		gcTime: 0,
	});
}
export function useAdjacentResult() {
	const client = useQueryClient();
	const { user } = useSession();
	return useMutation({
		mutationFn: (filter: ListAllResultsRequest) => client.fetchQuery({
			queryKey: quizzesKeys.allResults(user?.id ?? 0, filter),
			queryFn: ({ signal }) => quizzesApi.allResults(filter, signal),
			gcTime: 0,
			retry: false,
		}),
	});
}

export function useAllResults(filter: ListAllResultsRequest) {
	const { user } = useSession();
	return useQuery({
		refetchOnWindowFocus: 'always',
		meta: { skipGlobalError: true },
		queryKey: quizzesKeys.allResults(user?.id ?? 0, filter),
		queryFn: ({ signal }) => quizzesApi.allResults(filter, signal),
		enabled: isAdmin(user),
		retry: false,
		staleTime: 0,
		gcTime: 0,
	});
}
