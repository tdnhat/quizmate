import { useEffect } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { MessageContentType, WebSocketAction } from '@/shared/api/realtime/realtime-codes';
import { useRealtime } from '@/shared/api/realtime/use-realtime';
import { leaderboardsApi } from '../api/leaderboards.api';
import type { QuizLeaderboardResponse } from '../models/response/leaderboard.response';
import { leaderboardsKeys } from './leaderboards.keys';

export function useQuizLeaderboard(quizId: number, enabled: boolean, top = 10) {
	const queryClient = useQueryClient();

	const query = useQuery({
		queryKey: leaderboardsKeys.quiz(quizId, top),
		queryFn: () => leaderboardsApi.getQuizLeaderboard(quizId, top),
		enabled: enabled && quizId > 0,
	});

	useEffect(() => {
		if (!enabled || quizId <= 0) return;

		void leaderboardsApi.subscribe(quizId).catch(() => {});

		return () => {
			void leaderboardsApi.unsubscribe(quizId).catch(() => {});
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
				void leaderboardsApi.subscribe(quizId).catch(() => {});
			},
		},
	);

	return query;
}
