import {
	keepPreviousData,
	type QueryClient,
	useMutation,
	useQuery,
	useQueryClient,
} from '@tanstack/react-query';
import { useRef } from 'react';
import { arcadeApi } from '../api/arcade.api';
import type { ArcadeSessionResponse } from '../models/response/arcade.response';
import { createRequestId } from '../utils/request-id';
import { arcadeKeys } from './arcade.keys';

export function useTreasureProgress() {
	return useQuery({
		meta: { skipGlobalError: true },
		queryKey: arcadeKeys.treasure(),
		queryFn: ({ signal }) => arcadeApi.treasure(signal),
		retry: false,
		staleTime: 0,
	});
}

export function useArcadeTopics(enabled = true) {
	return useQuery({
		meta: { skipGlobalError: true },
		queryKey: arcadeKeys.topics(),
		enabled,
		queryFn: ({ signal }) => arcadeApi.topics(signal),
		staleTime: 0,
	});
}

export function useArcadeTopic(id: number) {
	return useQuery({
		meta: { skipGlobalError: true },
		queryKey: arcadeKeys.topic(id),
		queryFn: ({ signal }) => arcadeApi.topic(id, signal),
		enabled: id > 0,
		staleTime: 0,
	});
}

export function useArcadeHistory(topicId: number | undefined, page: number, pageSize: number) {
	return useQuery({
		meta: { skipGlobalError: true },
		queryKey: [...arcadeKeys.history(topicId), page, pageSize],
		queryFn: ({ signal }) => arcadeApi.history(topicId, { page, pageSize }, signal),
		placeholderData: keepPreviousData,
		staleTime: 0,
	});
}

export function useArcadeSession(id: number) {
	return useQuery({
		meta: { skipGlobalError: true },
		queryKey: arcadeKeys.session(id),
		queryFn: ({ signal }) => arcadeApi.session(id, signal),
		enabled: id > 0,
		retry: false,
		staleTime: Infinity,
	});
}

export function useArcadeSummary(id: number) {
	return useQuery({
		meta: { skipGlobalError: true },
		queryKey: arcadeKeys.summary(id),
		queryFn: ({ signal }) => arcadeApi.summary(id, signal),
		enabled: id > 0,
		retry: false,
	});
}

function refreshTopic(client: QueryClient, topicId: number, refetchType: 'active' | 'none') {
	void client.invalidateQueries({ queryKey: arcadeKeys.topics(), exact: true, refetchType });
	void client.invalidateQueries({ queryKey: arcadeKeys.topic(topicId), exact: true, refetchType });
}

export function useStartArcade() {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: arcadeApi.start,
		onSuccess: (_, request) => refreshTopic(queryClient, request.topicId, 'active'),
	});
}

/**
 * Checks the current turn. Resending the same answer for a position reuses its request ID,
 * so a retry after a lost response cannot record a second attempt.
 */
export function useCheckArcade(sessionId: number, topicId: number) {
	const queryClient = useQueryClient();
	const requestIds = useRef(new Map<string, string>());
	return useMutation({
		meta: { skipGlobalError: true },
		mutationFn: ({ position, answer }: { position: number; answer: number[] }) => {
			const key = `${position}:${answer.join(',')}`;
			let requestId = requestIds.current.get(key);
			if (!requestId) {
				requestId = createRequestId();
				requestIds.current.set(key, requestId);
			}
			return arcadeApi.check(sessionId, { position, requestId, answer });
		},
		onSuccess: (feedback) => {
			queryClient.setQueryData<ArcadeSessionResponse>(
				arcadeKeys.session(sessionId),
				(run) =>
					run && {
						...run,
						items: run.items.map((item) =>
							item.position === feedback.position ? { ...item, feedback } : item,
						),
					},
			);
			// The session uses the topic title only. Refresh progress on the next visit.
			refreshTopic(queryClient, topicId, 'none');
		},
		// The answer may have been saved before the connection dropped: reload the turn state.
		onError: () =>
			void queryClient.invalidateQueries({ queryKey: arcadeKeys.session(sessionId) }),
	});
}

export function useRetryArcade(sessionId: number) {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: () => arcadeApi.retry(sessionId),
		onSettled: () => queryClient.invalidateQueries({ queryKey: arcadeKeys.session(sessionId) }),
	});
}

export function useFinishArcade(sessionId: number, topicId: number) {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: () => arcadeApi.finish(sessionId),
		onSuccess: () => {
			refreshTopic(queryClient, topicId, 'active');
			void queryClient.invalidateQueries({ queryKey: arcadeKeys.session(sessionId) });
			void queryClient.invalidateQueries({ queryKey: arcadeKeys.summary(sessionId) });
			void queryClient.invalidateQueries({ queryKey: arcadeKeys.history() });
			void queryClient.invalidateQueries({ queryKey: arcadeKeys.history(topicId) });
		},
	});
}
