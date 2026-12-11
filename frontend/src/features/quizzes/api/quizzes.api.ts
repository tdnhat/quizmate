import { QUIZ_ENDPOINTS, RESULT_ENDPOINTS } from '@/config/api-endpoints';
import { buildQueryString } from '@/lib/query-string';
import { httpClient } from '@/shared/api/http-client';
import { normalizePagingParams } from '@/shared/api/paging';
import type { PagingParams, PagingResult } from '@/shared/types/paging';
import type { ListQuizzesRequest } from '../models/request/quiz-list-filter.request';
import type { SubmitResultRequest } from '../models/request/submit-result.request';
import type { QuizSummaryResponse, TakeQuizResponse } from '../models/response/quiz.response';
import type { ResultResponse } from '../models/response/result.response';

export const quizzesApi = {
	async list(filter: ListQuizzesRequest = {}): Promise<PagingResult<QuizSummaryResponse>> {
		const paging = normalizePagingParams({
			page: filter.page,
			pageSize: filter.pageSize,
		});
		const qs = buildQueryString({
			search: filter.search?.trim(),
			categorySlug: filter.categorySlug,
			duration: filter.duration,
			isPublic: filter.isPublic,
			difficulty: filter.difficulty,
			status: filter.status,
			tag: filter.tag,
			isDescending: filter.isDescending,
			sortBy: filter.sortBy,
			page: paging.page,
			pageSize: paging.pageSize,
		});
		const response = await httpClient.get<PagingResult<QuizSummaryResponse>>(
			`${QUIZ_ENDPOINTS.list}${qs}`,
		);
		return response.data;
	},

	async getBySlug(slug: string): Promise<TakeQuizResponse> {
		const response = await httpClient.get<TakeQuizResponse>(QUIZ_ENDPOINTS.bySlug(slug));
		return response.data;
	},

	async getByCategorySlug(
		slug: string,
		filter: Omit<ListQuizzesRequest, 'categorySlug'> = {},
	): Promise<PagingResult<QuizSummaryResponse>> {
		const paging = normalizePagingParams({
			page: filter.page,
			pageSize: filter.pageSize,
		});
		const qs = buildQueryString({
			search: filter.search?.trim(),
			duration: filter.duration,
			isPublic: filter.isPublic,
			difficulty: filter.difficulty,
			status: filter.status,
			tag: filter.tag,
			isDescending: filter.isDescending,
			sortBy: filter.sortBy,
			page: paging.page,
			pageSize: paging.pageSize,
		});
		const response = await httpClient.get<PagingResult<QuizSummaryResponse>>(
			`${QUIZ_ENDPOINTS.byCategorySlug(slug)}${qs}`,
		);
		return response.data;
	},

	async submitResult(request: SubmitResultRequest): Promise<number> {
		const response = await httpClient.post<number>(RESULT_ENDPOINTS.create, request);
		return response.data;
	},

	async getResultById(id: number): Promise<ResultResponse> {
		const response = await httpClient.get<ResultResponse>(RESULT_ENDPOINTS.byId(id));
		return response.data;
	},

	async listMyResults(params: PagingParams = {}): Promise<PagingResult<ResultResponse>> {
		const paging = normalizePagingParams(params);
		const qs = buildQueryString(paging);
		const response = await httpClient.get<PagingResult<ResultResponse>>(
			`${RESULT_ENDPOINTS.mine}${qs}`,
		);
		return response.data;
	},
};
