import { AI_CONVERSATION_ENDPOINTS } from '@/config/api-endpoints';
import { API_BASE_URL } from '@/config/env';
import type { SaveQuizDraftResponse } from '@/features/quiz-studio/models/response/quiz-draft.response';
import { language } from '@/lib/language';
import { buildQueryString } from '@/lib/query-string';
import { ApiError } from '@/shared/api/api-error';
import { httpClient } from '@/shared/api/http-client';
import { getAccessToken } from '@/shared/auth/token-storage';
import type { PagingResult } from '@/shared/types/paging';
import type {
	AiChatStreamEvent,
	AiConversationDetailsResponse,
	AiConversationSummaryResponse,
	ApplyAiProposalRequest,
	CreateAiConversationRequest,
	ListAiConversationsRequest,
	SendAiMessageRequest,
} from '../models/ai-chat.types';

function resolveUrl(path: string): string {
	const base = API_BASE_URL.replace(/\/+$/, '');
	const cleanPath = path.replace(/^\/+/, '');
	return `${base}/${cleanPath}`;
}

async function parseErrorResponse(response: Response): Promise<ApiError> {
	let detail = response.statusText || 'Request failed';
	let title = detail;
	try {
		const data = (await response.json()) as { title?: string; detail?: string; message?: string };
		if (data.title) title = data.title;
		if (data.detail || data.message) detail = data.detail || data.message || detail;
	} catch {
		// Keep default status text when body is not JSON.
	}
	return new ApiError({
		status: response.status,
		title,
		message: detail,
	});
}

export const aiChatApi = {
	async list(request: ListAiConversationsRequest = {}): Promise<PagingResult<AiConversationSummaryResponse>> {
		const query = buildQueryString({
			mode: request.mode,
			quizId: request.quizId,
			includeArchived: request.includeArchived,
			page: request.page,
			pageSize: request.pageSize,
		});
		const response = await httpClient.get<PagingResult<AiConversationSummaryResponse>>(
			`${AI_CONVERSATION_ENDPOINTS.list}${query}`,
		);
		return response.data;
	},

	async create(request: CreateAiConversationRequest): Promise<AiConversationDetailsResponse> {
		const response = await httpClient.post<AiConversationDetailsResponse>(
			AI_CONVERSATION_ENDPOINTS.create,
			request,
		);
		return response.data;
	},

	async getById(id: number): Promise<AiConversationDetailsResponse> {
		const response = await httpClient.get<AiConversationDetailsResponse>(
			AI_CONVERSATION_ENDPOINTS.byId(id),
		);
		return response.data;
	},

	async rename(id: number, title: string): Promise<AiConversationSummaryResponse> {
		const response = await httpClient.patch<AiConversationSummaryResponse>(
			AI_CONVERSATION_ENDPOINTS.rename(id),
			{ title },
		);
		return response.data;
	},

	async archive(id: number): Promise<void> {
		await httpClient.post(AI_CONVERSATION_ENDPOINTS.archive(id));
	},

	async applyProposal(
		conversationId: number,
		messageId: number,
		request: ApplyAiProposalRequest,
	): Promise<SaveQuizDraftResponse> {
		const response = await httpClient.post<SaveQuizDraftResponse>(
			AI_CONVERSATION_ENDPOINTS.applyProposal(conversationId, messageId),
			request,
		);
		return response.data;
	},

	async dismissProposal(conversationId: number, messageId: number): Promise<void> {
		await httpClient.post(AI_CONVERSATION_ENDPOINTS.dismissProposal(conversationId, messageId));
	},

	async streamMessage(
		conversationId: number,
		request: SendAiMessageRequest,
		onEvent: (event: AiChatStreamEvent) => void,
		signal?: AbortSignal,
	): Promise<void> {
		const token = getAccessToken();
		const headers: Record<string, string> = {
			'Content-Type': 'application/json',
			Accept: 'text/event-stream',
			'Accept-Language': language,
		};
		if (token) {
			headers.Authorization = `Bearer ${token}`;
		}

		const response = await fetch(resolveUrl(AI_CONVERSATION_ENDPOINTS.messages(conversationId)), {
			method: 'POST',
			headers,
			body: JSON.stringify(request),
			signal,
		});

		if (!response.ok) {
			throw await parseErrorResponse(response);
		}

		if (!response.body) {
			throw new Error('Streaming response body is unavailable.');
		}

		const reader = response.body.getReader();
		const decoder = new TextDecoder('utf-8');
		let buffer = '';

		try {
			while (true) {
				const { done, value } = await reader.read();
				if (done) break;

				buffer += decoder.decode(value, { stream: true });
				const frames = buffer.split(/\r?\n\r?\n/);
				buffer = frames.pop() ?? '';

				for (const frame of frames) {
					const dataLines = frame
						.split(/\r?\n/)
						.filter((line) => line.startsWith('data:'))
						.map((line) => line.slice(5).trimStart());

					if (dataLines.length === 0) continue;

					try {
						const parsed = JSON.parse(dataLines.join('\n')) as AiChatStreamEvent;
						onEvent(parsed);
					} catch {
						// Ignore malformed SSE frame.
					}
				}
			}
		} finally {
			reader.releaseLock();
		}
	},
};
