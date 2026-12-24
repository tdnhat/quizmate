import { toResultRow } from '../mappers/admin-list.mapper';
import type { ListAllResultsRequest } from '../models/request/list-all-results.request';
import { QUIZ_ENDPOINTS, RESULT_ENDPOINTS } from '@/config/api-endpoints';
import { buildQueryString } from '@/lib/query-string';
import { httpClient } from '@/shared/api/http-client';
import { normalizePagingParams } from '@/shared/api/paging';
import type { PagingParams, PagingResult } from '@/shared/types/paging';
import type { ListQuizzesRequest } from '../models/request/quiz-list-filter.request';
import type {
	ResultSubmissionStatusResponse,
	SubmitResultRequest,
} from '../models/request/submit-result.request';
import type { QuizSummaryResponse, TakeQuizResponse } from '../models/response/quiz.response';
import type { ResultResponse, ResultSummaryResponse } from '../models/response/result.response';

export const quizzesApi = {
	async management(filter: ListQuizzesRequest, signal: AbortSignal) {
		return (
			await httpClient.get<PagingResult<QuizSummaryResponse>>(QUIZ_ENDPOINTS.management, {
				params: filter,
				signal,
			})
		).data;
	},
	async allResults(params: ListAllResultsRequest, signal: AbortSignal) {
		const { data } = await httpClient.get<PagingResult<ResultSummaryResponse>>(
			RESULT_ENDPOINTS.list,
			{
				params,
				signal,
			},
		);
		return { ...data, items: data.items.map(toResultRow) };
	},
	async list(filter: ListQuizzesRequest = {}): Promise<PagingResult<QuizSummaryResponse>> {
		const paging = normalizePagingParams({
			page: filter.page,
			pageSize: filter.pageSize,
		});
		const qs = buildQueryString({
			search: filter.search?.trim(),
			gradeId: filter.gradeId,
			subjectSlug: filter.subjectSlug,
			subjectId: filter.subjectId,
			practiceOnly: filter.practiceOnly,
			topicId: filter.topicId,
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

	/** The published version of a quiz, without correct answers. */
	async getById(id: number): Promise<TakeQuizResponse> {
		const response = await httpClient.get<TakeQuizResponse>(QUIZ_ENDPOINTS.byId(id));
		return response.data;
	},

	async submitResult(request: SubmitResultRequest): Promise<number> {
		const response = await httpClient.post<number>(RESULT_ENDPOINTS.create, request);
		return response.data;
	},

	async getSubmissionStatus(clientSubmissionId: string): Promise<ResultSubmissionStatusResponse> {
		const response = await httpClient.get<ResultSubmissionStatusResponse>(
			RESULT_ENDPOINTS.submissionStatus(clientSubmissionId),
		);
		return response.data;
	},

	async abortSubmission(clientSubmissionId: string): Promise<ResultSubmissionStatusResponse> {
		const response = await httpClient.post<ResultSubmissionStatusResponse>(
			RESULT_ENDPOINTS.abortSubmission(clientSubmissionId),
		);
		return response.data;
	},

	async getResultById(id: number): Promise<ResultResponse> {
		const response = await httpClient.get<ResultResponse>(RESULT_ENDPOINTS.byId(id));
		return response.data;
	},

	async listMyResults(params: PagingParams = {}): Promise<PagingResult<ResultSummaryResponse>> {
		const paging = normalizePagingParams(params);
		const qs = buildQueryString(paging);
		const response = await httpClient.get<PagingResult<ResultSummaryResponse>>(
			`${RESULT_ENDPOINTS.mine}${qs}`,
		);
		return response.data;
	},
};
