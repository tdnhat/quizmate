import { useEffect, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { MessageContentType, WebSocketAction } from '@/shared/api/realtime/realtime-codes';
import { realtimeClient } from '@/shared/api/realtime/realtime-client';
import { useRealtime } from '@/shared/api/realtime/use-realtime';
import { useSession } from '@/shared/auth/use-session';
import { leaderboardsApi } from '../api/leaderboards.api';
import type { QuizLeaderboardResponse } from '../models/response/leaderboard.response';
import {
	applyLeaderboardUpdate,
	type QuizLeaderboardUpdatedMessage,
} from '../utils/leaderboard-update.utility';
import { leaderboardsKeys } from './leaderboards.keys';

/**
 * Loads a quiz leaderboard and keeps it live through the leaderboard hub.
 * The hub subscription belongs to this browser's realtime connection (its id rides on the
 * request), so the hook opens the shared connection first when no other screen has.
 * `isLive` is false when connecting or subscribing failed: the list is still correct
 * but only refreshes on reload. After a reconnect it subscribes again and reloads, since
 * pushes sent while it was offline are lost.
 */
export function useQuizLeaderboard(quizId: number, enabled: boolean, top = 10) {
	const queryClient = useQueryClient();
	const { token, user } = useSession();
	const currentUserId = user?.id;
	const [isLive, setIsLive] = useState(true);

	const query = useQuery({
		queryKey: leaderboardsKeys.quiz(quizId, top),
		queryFn: () => leaderboardsApi.getQuizLeaderboard(quizId, top),
		enabled: enabled && quizId > 0,
	});

	useEffect(() => {
		if (!enabled || quizId <= 0) return;

		let active = true;
		const connectAndSubscribe = async () => {
			if (token && !realtimeClient.connectionId) {
				await realtimeClient.connect(token);
			}
			await leaderboardsApi.subscribe(quizId);
		};
		connectAndSubscribe().then(
			() => active && setIsLive(true),
			() => active && setIsLive(false),
		);

		return () => {
			active = false;
			// Ignored on purpose: the screen is going away, and the hub drops the
			// subscription when the connection closes.
			leaderboardsApi.unsubscribe(quizId).catch(() => undefined);
		};
	}, [enabled, quizId, token]);

	useRealtime<QuizLeaderboardUpdatedMessage>(
		WebSocketAction.QuizLeaderboard,
		[MessageContentType.QuizLeaderboardUpdated],
		(payload) => {
			if (payload && payload.quizId === quizId) {
				queryClient.setQueryData<QuizLeaderboardResponse>(
					leaderboardsKeys.quiz(quizId, top),
					(previous) => applyLeaderboardUpdate(previous, payload, top, currentUserId),
				);
			}
		},
		{
			enabled: enabled && quizId > 0,
			onReconnected: () => {
				leaderboardsApi.subscribe(quizId).then(
					() => {
						setIsLive(true);
						void queryClient.invalidateQueries({
							queryKey: leaderboardsKeys.quiz(quizId, top),
						});
					},
					() => setIsLive(false),
				);
			},
		},
	);

	return { query, isLive };
}
