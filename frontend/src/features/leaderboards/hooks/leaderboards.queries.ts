import { useEffect, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { MessageContentType, WebSocketAction } from '@/shared/api/realtime/realtime-codes';
import { useRealtime } from '@/shared/api/realtime/use-realtime';
import { leaderboardsApi } from '../api/leaderboards.api';
import type { QuizLeaderboardResponse } from '../models/response/leaderboard.response';
import { leaderboardsKeys } from './leaderboards.keys';

/**
 * Loads a quiz leaderboard and keeps it live through the leaderboard hub.
 * `isLive` is false when the server-side subscription failed: the list is still correct
 * but only refreshes on reload.
 */
export function useQuizLeaderboard(quizId: number, enabled: boolean, top = 10) {
	const queryClient = useQueryClient();
	const [isLive, setIsLive] = useState(true);

	const query = useQuery({
		queryKey: leaderboardsKeys.quiz(quizId, top),
		queryFn: () => leaderboardsApi.getQuizLeaderboard(quizId, top),
		enabled: enabled && quizId > 0,
	});

	useEffect(() => {
		if (!enabled || quizId <= 0) return;

		let active = true;
		leaderboardsApi.subscribe(quizId).then(
			() => active && setIsLive(true),
			() => active && setIsLive(false),
		);

		return () => {
			active = false;
			// Ignored on purpose: the screen is going away, and the hub drops the
			// subscription when the connection closes.
			leaderboardsApi.unsubscribe(quizId).catch(() => undefined);
		};
	}, [enabled, quizId]);

	useRealtime<QuizLeaderboardResponse>(
		WebSocketAction.QuizLeaderboard,
		[MessageContentType.QuizLeaderboardUpdated],
		(payload) => {
			if (payload && payload.quizId === quizId) {
				queryClient.setQueryData(leaderboardsKeys.quiz(quizId, top), payload);
			}
		},
		{
			enabled: enabled && quizId > 0,
			onReconnected: () => {
				leaderboardsApi.subscribe(quizId).then(
					() => setIsLive(true),
					() => setIsLive(false),
				);
			},
		},
	);

	return { query, isLive };
}
