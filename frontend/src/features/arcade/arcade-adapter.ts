import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { httpClient } from '@/shared/api/http-client';

export interface ArcadeMiniGame {
	slug: string;
	title: string;
	description: string;
	mechanic: string;
	stageCount: number;
	topicIdHint: number;
}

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
	stageCount?: number;
	starsEarned?: number;
}

export interface ArcadeHistoryItem {
	id: number;
	topicId?: number;
	topicName?: string;
	score: number;
	starsEarned?: number;
	playedAt: string;
}

export interface ArcadeSessionData {
	id: number;
	topicId?: number;
	topicName?: string;
	score: number;
	heartsRemaining?: number;
	combo?: number;
	challenges?: Array<{
		id: number;
		prompt: string;
		options: Array<{ id: string; text: string }>;
	}>;
}

export interface ArcadeSummaryData {
	sessionId: number;
	topicName?: string;
	score: number;
	starsEarned: number;
	xpEarned?: number;
	coinsEarned?: number;
	isNewRecord?: boolean;
}

export interface TreasureIslandState {
	currentChapter?: number;
	unlockedNodeIndex?: number;
	claimedChests?: number[];
	totalStars?: number;
}

/**
 * Typed catalog for the 4 Arcade mini-games & badge cabinet (be-fe-integration-notes.md §3).
 * Pairs cleanly with real `ArcadeController` endpoints below.
 */
export const ARCADE_MINI_GAMES: ArcadeMiniGame[] = [
	{
		slug: 'phan-xa-60s',
		title: 'Phản Xạ 60s',
		description: 'Trả lời siêu tốc trong 60 giây để nối dài chuỗi combo.',
		mechanic: 'Tốc độ',
		stageCount: 6,
		topicIdHint: 1,
	},
	{
		slug: 'xuong-ghep-manh',
		title: 'Xưởng Ghép Mảnh',
		description: 'Ghép cặp khái niệm và công thức chính xác để mở rương thưởng.',
		mechanic: 'Ghép nối',
		stageCount: 6,
		topicIdHint: 2,
	},
	{
		slug: 'tho-san-loi-sai',
		title: 'Thợ Săn Lỗi Sai',
		description: 'Phát hiện bước giải sai ẩn trong các bài toán quen thuộc.',
		mechanic: 'Phân tích',
		stageCount: 5,
		topicIdHint: 3,
	},
	{
		slug: 'ke-la-mat',
		title: 'Kẻ Lạ Mặt',
		description: 'Tìm phần tử khác biệt quy luật trong bộ dữ liệu.',
		mechanic: 'Suy luận',
		stageCount: 5,
		topicIdHint: 4,
	},
];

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
			const res = await httpClient.post<{ id?: number } | number>('/arcade/sessions', { topicId });
			return typeof res.data === 'number' ? res.data : (res.data.id ?? 1);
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
		queryFn: async () => (await httpClient.get<ArcadeHistoryItem[]>('/arcade/history')).data,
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
		onSuccess: () => {
			void queryClient.invalidateQueries({ queryKey: ['arcade-treasure-island'] });
		},
	});
}
