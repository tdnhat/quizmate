import { useEffect, useRef } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { assignmentKeys } from '@/features/assignments';
import { libraryKeys } from '@/features/library';
import { useSession } from '@/shared/auth/use-session';
import { analyticsApi as api } from '../api/analytics.api';
import type { ListMistakesRequest } from '../models/request/list-mistakes.request';
import type { CreateRemedialAssignmentRequest } from '../models/request/remedial-assignment.request';
import { analyticsKeys as keys } from './analytics.keys';

export function useLearning(f: ListMistakesRequest) {
	const { user } = useSession();
	const client = useQueryClient();
	const id = user?.id ?? 0;
	const skills = useQuery({
		meta: { skipGlobalError: true },
		refetchOnWindowFocus: 'always',
		queryKey: keys.skills(id, f.subjectId),
		queryFn: () => api.skills(f.subjectId),
		enabled: !!id,
		staleTime: 0,
		gcTime: 0,
		refetchInterval: (q) =>
			q.state.status === 'success' &&
			q.state.data?.hasPendingAnalytics &&
			q.state.dataUpdateCount < 10
				? 3000
				: false,
	});
	const mistakes = useQuery({
		meta: { skipGlobalError: true },
		refetchOnWindowFocus: 'always',
		queryKey: keys.mistakes(id, f),
		queryFn: () => api.mistakes(f),
		enabled: !!id,
		staleTime: 0,
		gcTime: 0,
		retry: false,
	});
	// New mistakes appear once the pending analytics job finishes, so refresh the list then.
	const pending = !!skills.data?.hasPendingAnalytics;
	const wasPending = useRef(pending);
	useEffect(() => {
		if (wasPending.current && !pending)
			void client.invalidateQueries({ queryKey: keys.mistakesRoot(id) });
		wasPending.current = pending;
	}, [client, id, pending]);
	return { skills, mistakes };
}
export function usePractice() {
	const client = useQueryClient();
	return useMutation({
		mutationFn: api.practice,
		meta: { skipGlobalError: true },
		onSuccess: () => {
			void client.invalidateQueries({ queryKey: libraryKeys.all });
		},
	});
}
export function useHeatmap(id: number, subject?: number) {
	const { user } = useSession();
	return useQuery({
		meta: { skipGlobalError: true },
		refetchOnWindowFocus: 'always',
		queryKey: keys.heatmap(user?.id ?? 0, id, subject),
		queryFn: () => api.heatmap(id, subject),
		refetchInterval: (q) => q.state.status === 'success' && q.state.data?.hasPendingAnalytics &&
			q.state.dataUpdateCount < 10 ? 3000 : false,
		enabled: !!user && !!id,
		staleTime: 0,
		gcTime: 0,
		retry: false,
	});
}
export function useRemedial(id: number) {
	const client = useQueryClient();
	return useMutation({
		mutationFn: (input: CreateRemedialAssignmentRequest) => api.remedial(id, input),
		meta: { skipGlobalError: true },
		onSuccess: () => {
			void client.invalidateQueries({ queryKey: assignmentKeys.all });
			void client.invalidateQueries({ queryKey: libraryKeys.all });
		},
	});
}
