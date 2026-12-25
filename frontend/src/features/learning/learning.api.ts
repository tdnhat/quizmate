import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { API_BASE_URL } from '@/config/env';
import { httpClient } from '@/shared/api/http-client';
import { getAccessToken } from '@/shared/auth/token-storage';
import type { PagingResult } from '@/features/discover/discover.types';
import type {
	AiConversationDetails,
	AiConversationSummary,
	MistakeEntryItem,
	ResultDetailResponse,
	ResultSummaryItem,
	StudentSkillMapResponse,
	SubmitResultPayload,
	TakeQuizPayload,
} from './learning.types';

export function useTakeQuizQuery(quizId: string | undefined) {
	return useQuery({
		queryKey: ['take-quiz', quizId],
		enabled: Boolean(quizId),
		queryFn: async () => {
			const res = await httpClient.get<TakeQuizPayload>(`/quizzes/${quizId}`);
			return res.data;
		},
	});
}

export function useSubmitResultMutation() {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: async (payload: SubmitResultPayload) => {
			const res = await httpClient.post<number>('/results', {
				...payload,
				source: { Solo: 0, Assignment: 1, SmartPractice: 2, Retry: 3 }[payload.source],
			});
			return res.data;
		},
		onSuccess: () => {
			void queryClient.invalidateQueries({ queryKey: ['my-results'] });
			void queryClient.invalidateQueries({ queryKey: ['learning-progress-mine'] });
		},
	});
}

export function useResultDetailQuery(resultId: string | undefined) {
	return useQuery({
		queryKey: ['result-detail', resultId],
		enabled: Boolean(resultId),
		retry: false,
		queryFn: async () => {
			const res = await httpClient.get<ResultDetailResponse>(`/results/${resultId}`);
			return res.data;
		},
	});
}

export function useMyResultsQuery(pageNumber = 1, pageSize = 20) {
	return useQuery({
		queryKey: ['my-results', pageNumber, pageSize],
		queryFn: async () => {
			const res = await httpClient.get<PagingResult<ResultSummaryItem>>('/results/mine', {
				params: { pageNumber, pageSize },
			});
			return res.data;
		},
	});
}

export function useSkillMapQuery() {
	return useQuery({
		queryKey: ['skill-map-mine'],
		queryFn: async () => {
			const res = await httpClient.get<StudentSkillMapResponse>('/analytics/skill-map/mine');
			return res.data;
		},
	});
}

export function useMistakesQuery(pageNumber = 1, pageSize = 20) {
	return useQuery({
		queryKey: ['mistakes-mine', pageNumber, pageSize],
		queryFn: async () => {
			const res = await httpClient.get<PagingResult<MistakeEntryItem>>('/analytics/mistakes/mine', {
				params: { pageNumber, pageSize },
			});
			return res.data;
		},
	});
}

export function useCreateSmartPracticeMutation() {
	return useMutation({
		mutationFn: async (payload: { questionCount?: number; subjectId: number }) => {
			const res = await httpClient.post<{ quizId: number }>('/analytics/smart-practice', payload);
			return res.data;
		},
	});
}

export function useAiConversationsQuery(mode: 'StudyTutor' | 'StudioCopilot') {
	return useQuery({
		queryKey: ['ai-conversations', mode],
		queryFn: async () => {
			const res = await httpClient.get<PagingResult<AiConversationSummary>>('/ai-conversations', {
				params: { mode, pageNumber: 1, pageSize: 30 },
			});
			return res.data;
		},
	});
}

export function useAiConversationDetailQuery(conversationId: number | null) {
	return useQuery({
		queryKey: ['ai-conversation-detail', conversationId],
		enabled: Boolean(conversationId),
		queryFn: async () => {
			const res = await httpClient.get<AiConversationDetails>(`/ai-conversations/${conversationId}`);
			return res.data;
		},
	});
}

export function useCreateAiConversationMutation() {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: async (payload: {
			mode: 'StudyTutor' | 'StudioCopilot';
			title?: string;
			quizId?: number;
			resultId?: number;
			mistakeEntryId?: number;
		}) => {
			const res = await httpClient.post<AiConversationDetails>('/ai-conversations', payload);
			return res.data;
		},
		onSuccess: (_, variables) => {
			void queryClient.invalidateQueries({ queryKey: ['ai-conversations', variables.mode] });
		},
	});
}

export interface StreamSseEvent {
	type: string;
	delta?: string;
	toolName?: string;
	toolStatus?: string;
	errorMessage?: string;
	proposal?: unknown;
}

export async function streamAiMessage(
	conversationId: number,
	body: {
		content: string;
		sourceText?: string;
		requestProposal?: boolean;
		questionCount?: number;
	},
	onEvent: (event: StreamSseEvent) => void,
	signal?: AbortSignal,
): Promise<void> {
	const token = getAccessToken();
	const response = await fetch(`${API_BASE_URL}/ai-conversations/${conversationId}/messages`, {
		method: 'POST',
		headers: {
			'Content-Type': 'application/json',
			'Accept-Language': 'vi-VN',
			...(token ? { Authorization: `Bearer ${token}` } : {}),
		},
		body: JSON.stringify(body),
		signal,
	});

	if (!response.ok || !response.body) {
		throw new Error('Không thể kết nối Gia sư AI. Vui lòng thử lại.');
	}

	const reader = response.body.getReader();
	const decoder = new TextDecoder();
	let buffer = '';

	while (true) {
		const { done, value } = await reader.read();
		if (done) break;
		buffer += decoder.decode(value, { stream: true });
		const blocks = buffer.split('\n\n');
		buffer = blocks.pop() ?? '';

		for (const block of blocks) {
			const dataLine = block.split('\n').find((line) => line.startsWith('data:'));
			if (!dataLine) continue;
			const rawJson = dataLine.slice(5).trim();
			if (!rawJson) continue;
			try {
				onEvent(JSON.parse(rawJson) as StreamSseEvent);
			} catch {
				// Skip malformed SSE chunks safely
			}
		}
	}
}
