import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { httpClient } from '@/shared/api/http-client';

export interface ArcadeBadgeItem {
	slug: string;
	title: string;
	condition: string;
	unlocked: boolean;
}

export interface ArcadeTopicSummary {
	id: number;
	name: string;
	slug?: string;
	description?: string | null;
	challengeCount: number;
	activeSessionId: number | null;
	subject: string;
	grade: string;
}

export interface ArcadeHistoryItem {
	id: number;
	topicId: number;
	finishedAt: string;
	total: number;
	firstCorrect: number;
	corrected: number;
}

export interface ArcadeSessionData {
	id: number;
	topicId: number;
	finishedAt: string | null;
	items: Array<{
		position: number;
		isRetry: boolean;
		prompt: string;
		slots: number;
		steps: string[];
		choices: Array<{ id: number; text: string }>;
		feedback: { correct: boolean; explanation: string } | null;
	}>;
}

export interface ArcadeSummaryData extends ArcadeHistoryItem {
	remaining: number;
}

export interface TreasureIslandState {
	version: number;
	stars: number[];
	coins: number[][];
	run: { level: number; stage: number; misses: number[]; solved?: number[] | null } | null;
	ended: boolean;
}

export const ARCADE_BADGES: ArcadeBadgeItem[] = [
	{ slug: 'tia-chop-60s', title: 'Tia chớp 60s', condition: 'Đạt 10 câu đúng trong 1 màn Phản Xạ', unlocked: false },
	{ slug: 'combo-5', title: 'Combo ×5', condition: 'Trả lời đúng 5 câu liên tiếp', unlocked: false },
	{ slug: 'thuy-thu-tap-su', title: 'Thủy thủ tập sự', condition: 'Hoàn thành ải đầu tiên trên Đảo Kho Báu', unlocked: false },
	{ slug: 'san-40-sao', title: 'Săn 40 sao', condition: 'Tích lũy tổng cộng 40 sao Arcade', unlocked: false },
	{ slug: 'vua-dai-so', title: 'Vua Đại Số', condition: 'Đạt 3 sao ở toàn bộ ải Đại Số', unlocked: false },
	{ slug: 'chu-dao-6', title: 'Chủ đảo 6', condition: 'Mở khóa hết rương thưởng chương 6', unlocked: false },
];

export function useArcadeTopicsQuery() {
	return useQuery({
		queryKey: ['arcade-topics'],
		queryFn: async () => (await httpClient.get<ArcadeTopicSummary[]>('/arcade/topics')).data,
	});
}

export function useArcadeTopicDetailQuery(topicId: string | undefined) {
	return useQuery({
		queryKey: ['arcade-topic', topicId],
		enabled: Boolean(topicId),
		queryFn: async () => (await httpClient.get<ArcadeTopicSummary>(`/arcade/topics/${topicId}`)).data,
	});
}

export function useCreateArcadeSessionMutation() {
	return useMutation({
		mutationFn: async (topicId: number) => {
			const res = await httpClient.post<number>('/arcade/sessions', { topicId });
			return res.data;
		},
	});
}

export function useArcadeSessionQuery(sessionId: string | undefined) {
	return useQuery({
		queryKey: ['arcade-session', sessionId],
		enabled: Boolean(sessionId),
		queryFn: async () => (await httpClient.get<ArcadeSessionData>(`/arcade/sessions/${sessionId}`)).data,
	});
}

export function useArcadeSummaryQuery(sessionId: string | undefined) {
	return useQuery({
		queryKey: ['arcade-summary', sessionId],
		enabled: Boolean(sessionId),
		queryFn: async () => (await httpClient.get<ArcadeSummaryData>(`/arcade/sessions/${sessionId}/summary`)).data,
	});
}

export function useArcadeHistoryQuery() {
	return useQuery({
		queryKey: ['arcade-history'],
		queryFn: async () => (await httpClient.get<{ items: ArcadeHistoryItem[] }>('/arcade/history')).data.items,
	});
}

export function useTreasureIslandQuery() {
	return useQuery({
		queryKey: ['arcade-treasure-island'],
		queryFn: async () => (await httpClient.get<TreasureIslandState>('/arcade/treasure-island')).data,
	});
}

export function useUpdateTreasureIslandMutation() {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: async (state: TreasureIslandState) => httpClient.put('/arcade/treasure-island', state),
		onSettled: async () => {
			await queryClient.invalidateQueries({ queryKey: ['arcade-treasure-island'] });
		},
	});
}
