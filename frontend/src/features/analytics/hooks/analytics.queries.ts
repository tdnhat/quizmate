import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { assignmentKeys } from '@/features/assignments';
import { libraryKeys } from '@/features/library';
import { useSession } from '@/shared/auth/use-session';
import { analyticsApi as api } from '../api/analytics.api';
import type { Filter, RemedialInput } from '../models/analytics';
import { analyticsKeys as keys } from './analytics.keys';

export function useLearning(f: Filter) {
	const { user } = useSession();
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
		queryKey: keys.mistakes(id, f, !!skills.data?.hasPendingAnalytics),
		queryFn: () => api.mistakes(f),
		enabled: !!id,
		staleTime: 0,
		gcTime: 0,
		retry: false,
	});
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
		enabled: !!user && !!id,
		staleTime: 0,
		gcTime: 0,
		retry: false,
	});
}
export function useRemedial(id: number) {
	const client = useQueryClient();
	return useMutation({
		mutationFn: (input: RemedialInput) => api.remedial(id, input),
		meta: { skipGlobalError: true },
		onSuccess: () => {
			void client.invalidateQueries({ queryKey: assignmentKeys.all });
			void client.invalidateQueries({ queryKey: libraryKeys.all });
		},
	});
}
