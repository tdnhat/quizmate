import { QUIZ_ENDPOINTS, SAVED_QUIZ_ENDPOINTS } from '@/config/api-endpoints';
import type { ListQuizzesRequest } from '@/features/quizzes/models/request/quiz-list-filter.request';
import type { QuizSummaryResponse } from '@/features/quizzes/models/response/quiz.response';
import { buildQueryString } from '@/lib/query-string';
import { httpClient } from '@/shared/api/http-client';
import { normalizePagingParams } from '@/shared/api/paging';
import type { PagingParams, PagingResult } from '@/shared/types/paging';
import type { SavedQuizStatusResponse } from '../models/response/saved-quiz.response';

export const libraryApi = {
	async listMyQuizzes(
		filter: ListQuizzesRequest = {},
	): Promise<PagingResult<QuizSummaryResponse>> {
		const paging = normalizePagingParams({
			page: filter.page,
			pageSize: filter.pageSize,
		});
		const qs = buildQueryString({
			search: filter.search?.trim(),
			categorySlug: filter.categorySlug,
			difficulty: filter.difficulty,
			status: filter.status,
			isPublic: filter.isPublic,
			isDescending: filter.isDescending,
			sortBy: filter.sortBy,
			page: paging.page,
			pageSize: paging.pageSize,
		});
		const response = await httpClient.get<PagingResult<QuizSummaryResponse>>(
			`${QUIZ_ENDPOINTS.mine}${qs}`,
		);
		return response.data;
	},

	async listSavedQuizzes(params: PagingParams = {}): Promise<PagingResult<QuizSummaryResponse>> {
		const paging = normalizePagingParams(params);
		const qs = buildQueryString(paging);
		const response = await httpClient.get<PagingResult<QuizSummaryResponse>>(
			`${SAVED_QUIZ_ENDPOINTS.list}${qs}`,
		);
		return response.data;
	},

	async toggleSavedQuiz(quizId: number): Promise<SavedQuizStatusResponse> {
		const response = await httpClient.post<SavedQuizStatusResponse>(
			SAVED_QUIZ_ENDPOINTS.toggle(quizId),
		);
		return response.data;
	},

	async getSavedQuizStatus(quizId: number): Promise<SavedQuizStatusResponse> {
		const response = await httpClient.get<SavedQuizStatusResponse>(
			SAVED_QUIZ_ENDPOINTS.status(quizId),
		);
		return response.data;
	},
};
