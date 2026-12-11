import { keepPreviousData, useMutation, useQuery } from '@tanstack/react-query';
import { notify } from '@/shared/notify';
import { quizzesApi } from '../api/quizzes.api';
import { TAKE_QUIZ_MESSAGES } from '../configurations/messages.const';
import type { ListQuizzesRequest } from '../models/request/quiz-list-filter.request';
import type { SubmitResultRequest } from '../models/request/submit-result.request';
import { quizzesKeys } from './quizzes.keys';

export function useQuizzesList(filter: ListQuizzesRequest) {
	return useQuery({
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

export function useQuizBySlug(slug: string) {
	return useQuery({
		queryKey: quizzesKeys.detail(slug),
		queryFn: () => quizzesApi.getBySlug(slug),
		enabled: Boolean(slug),
	});
}

export function useSubmitResultMutation() {
	return useMutation({
		mutationFn: (request: SubmitResultRequest) => quizzesApi.submitResult(request),
		onSuccess: () => {
			notify.success(TAKE_QUIZ_MESSAGES.submittedToast);
		},
	});
}

export function useResultById(resultId: number | undefined) {
	return useQuery({
		queryKey: quizzesKeys.result(resultId ?? 0),
		queryFn: () => quizzesApi.getResultById(resultId!),
		enabled: Boolean(resultId && resultId > 0),
	});
}
