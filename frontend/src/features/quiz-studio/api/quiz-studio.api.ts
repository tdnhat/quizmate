import { QUIZ_ENDPOINTS } from '@/config/api-endpoints';
import { buildQueryString } from '@/lib/query-string';
import type { QuizResponse } from '@/features/quizzes';
import { httpClient } from '@/shared/api/http-client';
import type { DraftVersion } from '@/shared/types/ids';
import type {
	GenerateQuizRequest,
	SaveQuizDraftRequest,
	UpdateQuizVisibilityRequest,
} from '../models/request/quiz-draft.request';
import type {
	GeneratedQuizDraftResponse,
	QuizPublishResponse,
	QuizPublishValidationResponse,
	SaveQuizDraftResponse,
	ThumbnailResponse,
} from '../models/response/quiz-draft.response';

const AI_DRAFT_TIMEOUT_MS = 45_000;
// Publishing copies the draft into a new published version, which can outlast the default timeout.
const PUBLISH_TIMEOUT_MS = 60_000;

export const quizStudioApi = {
	async getDraft(id: number): Promise<QuizResponse> {
		const response = await httpClient.get<QuizResponse>(QUIZ_ENDPOINTS.draft(id));
		return response.data;
	},

	async createDraft(request: SaveQuizDraftRequest): Promise<SaveQuizDraftResponse> {
		const response = await httpClient.post<SaveQuizDraftResponse>(
			QUIZ_ENDPOINTS.drafts,
			request,
		);
		return response.data;
	},

	async saveDraft(id: number, request: SaveQuizDraftRequest): Promise<SaveQuizDraftResponse> {
		const response = await httpClient.put<SaveQuizDraftResponse>(
			QUIZ_ENDPOINTS.draft(id),
			request,
		);
		return response.data;
	},

	async publish(id: number, expectedDraftVersion?: DraftVersion): Promise<QuizPublishResponse> {
		const qs = buildQueryString({ expectedDraftVersion });
		const response = await httpClient.post<QuizPublishResponse>(
			`${QUIZ_ENDPOINTS.publish(id)}${qs}`,
			undefined,
			{ timeout: PUBLISH_TIMEOUT_MS },
		);
		return response.data;
	},

	async validatePublish(id: number): Promise<QuizPublishValidationResponse> {
		const response = await httpClient.get<QuizPublishValidationResponse>(
			QUIZ_ENDPOINTS.publishValidation(id),
		);
		return response.data;
	},

	async getPublishTracking(id: number, trackingId: string): Promise<QuizPublishResponse> {
		const response = await httpClient.get<QuizPublishResponse>(
			QUIZ_ENDPOINTS.publishTracking(id, trackingId),
		);
		return response.data;
	},

	async discardDraft(id: number, expectedDraftVersion: DraftVersion): Promise<number> {
		const qs = buildQueryString({ expectedDraftVersion });
		const response = await httpClient.post<number>(QUIZ_ENDPOINTS.discardDraft(id) + qs);
		return response.data;
	},

	async archive(id: number, expectedDraftVersion?: DraftVersion): Promise<number> {
		const qs = buildQueryString({ expectedDraftVersion });
		const response = await httpClient.post<number>(QUIZ_ENDPOINTS.archive(id) + qs);
		return response.data;
	},

	async reactivate(id: number): Promise<number> {
		const response = await httpClient.post<number>(QUIZ_ENDPOINTS.reactivate(id));
		return response.data;
	},

	async duplicate(id: number): Promise<number> {
		const response = await httpClient.post<number>(QUIZ_ENDPOINTS.duplicate(id));
		return response.data;
	},

	async updateVisibility(id: number, request: UpdateQuizVisibilityRequest): Promise<number> {
		const response = await httpClient.patch<number>(QUIZ_ENDPOINTS.visibility(id), request);
		return response.data;
	},

	async remove(id: number): Promise<void> {
		await httpClient.delete(QUIZ_ENDPOINTS.byId(id));
	},

	async uploadThumbnail(file: File): Promise<ThumbnailResponse> {
		const formData = new FormData();
		formData.append('file', file);
		const response = await httpClient.post<ThumbnailResponse>(
			QUIZ_ENDPOINTS.thumbnails,
			formData,
			{ headers: { 'Content-Type': 'multipart/form-data' } },
		);
		return response.data;
	},

	async deleteThumbnail(publicId: string): Promise<void> {
		await httpClient.delete(QUIZ_ENDPOINTS.thumbnailById(publicId));
	},

	async uploadQuestionImage(file: File): Promise<{ imageUrl: string }> {
		const formData = new FormData();
		formData.append('file', file);
		const response = await httpClient.post<{ imageUrl: string }>(
			QUIZ_ENDPOINTS.questionImages,
			formData,
			{ headers: { 'Content-Type': 'multipart/form-data' } },
		);
		return response.data;
	},

	async deleteQuestionImage(publicId: string): Promise<void> {
		await httpClient.delete(QUIZ_ENDPOINTS.questionImageById(publicId));
	},

	async generateDraft(request: GenerateQuizRequest): Promise<GeneratedQuizDraftResponse> {
		const response = await httpClient.post<GeneratedQuizDraftResponse>(
			QUIZ_ENDPOINTS.generateDraft,
			request,
			{ timeout: AI_DRAFT_TIMEOUT_MS },
		);
		return response.data;
	},
};
