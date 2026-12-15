import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { MessageContentType, WebSocketAction } from '@/shared/api/realtime/realtime-codes';
import { realtimeClient } from '@/shared/api/realtime/realtime-client';
import type { SessionUser } from '@/shared/auth/session.queries';
import * as useSessionModule from '@/shared/auth/use-session';
import { leaderboardsApi } from '../api/leaderboards.api';
import type {
	QuizLeaderboardEntryResponse,
	QuizLeaderboardResponse,
} from '../models/response/leaderboard.response';
import { useQuizLeaderboard } from './leaderboards.queries';

function entry(userId: number, rank: number): QuizLeaderboardEntryResponse {
	return {
		rank,
		userId,
		username: `user${userId}`,
		displayName: `User ${userId}`,
		avatarUrl: '',
		score: 10 - rank,
		maxScore: 10,
		passRate: 1,
		timeTaken: 30,
		attemptedAt: '2026-12-15T08:00:00Z',
	};
}

const initial: QuizLeaderboardResponse = {
	quizId: 4,
	entries: [entry(1, 1)],
	currentUserRank: 12,
	currentUserEntry: entry(9, 12),
	totalRankedUsers: 12,
};

function wrapper({ children }: { children: ReactNode }) {
	const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
	return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>;
}

describe('useQuizLeaderboard', () => {
	let reconnect: (() => void) | undefined;

	beforeEach(() => {
		vi.restoreAllMocks();
		reconnect = undefined;
		vi.spyOn(useSessionModule, 'useSession').mockReturnValue({
			user: { id: 9 } as SessionUser,
			token: 'user-token',
			isAuthenticated: true,
			isLoading: false,
			isSessionPaused: false,
			setSession: vi.fn(),
			clearSession: vi.fn(),
		});
		vi.spyOn(realtimeClient, 'connect').mockResolvedValue('connection-1');
		vi.spyOn(realtimeClient, 'onReconnected').mockImplementation((callback) => {
			reconnect = callback;
			return () => undefined;
		});
		vi.spyOn(leaderboardsApi, 'subscribe').mockResolvedValue();
		vi.spyOn(leaderboardsApi, 'unsubscribe').mockResolvedValue();
	});

	it('keeps the caller rank when a push updates the top entries', async () => {
		vi.spyOn(leaderboardsApi, 'getQuizLeaderboard').mockResolvedValue(initial);
		const { result } = renderHook(() => useQuizLeaderboard(4, true, 1), { wrapper });
		await waitFor(() => expect(result.current.query.data).toEqual(initial));

		act(() => {
			realtimeClient.dispatchEnvelope({
				action: WebSocketAction.QuizLeaderboard,
				data: {
					senderId: null,
					messageContentType: MessageContentType.QuizLeaderboardUpdated,
					message: {
						quizId: 4,
						entries: [entry(2, 1), entry(1, 2)],
						totalRankedUsers: 13,
					},
				},
			});
		});

		// Query notifies its observers on the next tick.
		await waitFor(() =>
			expect(result.current.query.data?.entries.map((item) => item.userId)).toEqual([2]),
		);
		expect(result.current.query.data?.totalRankedUsers).toBe(13);
		expect(result.current.query.data?.currentUserRank).toBe(12);
	});

	it('subscribes again and reloads after a reconnect', async () => {
		const load = vi
			.spyOn(leaderboardsApi, 'getQuizLeaderboard')
			.mockResolvedValueOnce(initial)
			.mockResolvedValueOnce({ ...initial, totalRankedUsers: 20 });
		const { result } = renderHook(() => useQuizLeaderboard(4, true, 1), { wrapper });
		await waitFor(() => expect(result.current.query.data?.totalRankedUsers).toBe(12));
		await waitFor(() => expect(reconnect).toBeDefined());

		await act(async () => reconnect?.());

		await waitFor(() => expect(result.current.query.data?.totalRankedUsers).toBe(20));
		expect(leaderboardsApi.subscribe).toHaveBeenCalledTimes(2);
		expect(load).toHaveBeenCalledTimes(2);
		expect(result.current.isLive).toBe(true);
	});
});
