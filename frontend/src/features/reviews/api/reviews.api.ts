import { REVIEW_ENDPOINTS } from '@/config/api-endpoints';
import { buildQueryString } from '@/lib/query-string';
import { httpClient } from '@/shared/api/http-client';
import { normalizePagingParams } from '@/shared/api/paging';
import type { PagingParams, PagingResult } from '@/shared/types/paging';
import type {
	SubmitQuizReviewRequest,
	UpdateQuizReviewRequest,
} from '../models/request/review.request';
import type {
	GetQuizReviewSummaryResponse,
	QuizReviewResponse,
} from '../models/response/review.response';

export const reviewsApi = {
	async byId(quizId: number, reviewId: number, signal: AbortSignal) {
		return (
			await httpClient.get<QuizReviewResponse>(REVIEW_ENDPOINTS.byId(quizId, reviewId), {
				signal,
			})
		).data;
	},
	async list(
		quizId: number,
		params: PagingParams = {},
	): Promise<PagingResult<QuizReviewResponse>> {
		const paging = normalizePagingParams(params);
		const qs = buildQueryString(paging);
		const response = await httpClient.get<PagingResult<QuizReviewResponse>>(
			`${REVIEW_ENDPOINTS.list(quizId)}${qs}`,
		);
		return response.data;
	},

	async getSummary(quizId: number): Promise<GetQuizReviewSummaryResponse> {
		const response = await httpClient.get<GetQuizReviewSummaryResponse>(
			REVIEW_ENDPOINTS.summary(quizId),
		);
		return response.data;
	},

	async create(quizId: number, request: SubmitQuizReviewRequest): Promise<number> {
		const response = await httpClient.post<number>(REVIEW_ENDPOINTS.list(quizId), request);
		return response.data;
	},

	async update(
		quizId: number,
		reviewId: number,
		request: UpdateQuizReviewRequest,
	): Promise<number> {
		const response = await httpClient.put<number>(
			REVIEW_ENDPOINTS.byId(quizId, reviewId),
			request,
		);
		return response.data;
	},

	async remove(quizId: number, reviewId: number): Promise<void> {
		await httpClient.delete(REVIEW_ENDPOINTS.byId(quizId, reviewId));
	},
};
