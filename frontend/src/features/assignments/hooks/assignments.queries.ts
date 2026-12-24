import { useCallback } from 'react';
import { useQuery, useMutation, useQueryClient, type QueryClient } from '@tanstack/react-query';
import { libraryKeys } from '@/features/library';
import { quizzesKeys } from '@/features/quizzes';
import { useSession } from '@/shared/auth/use-session';
import { notify } from '@/shared/notify';
import { assignmentsApi as api } from '../api/assignments.api';
import { availability, canStart } from '../configurations/assignment.schema';
import { ASSIGNMENT_MESSAGES as M } from '../configurations/messages.const';
import type { AssignmentFilter, AssignmentInput, ManagedSubmissionFilter } from '../models/request/assignment.request';
import { assignmentKeys as keys } from './assignments.keys';
export function refreshAssignments(client: QueryClient, submittedBy?: number) {
	// Refresh lists and scores without reopening a finished take route during navigation.
	void client.invalidateQueries({ queryKey: submittedBy ? keys.records(submittedBy) : keys.all });
	void client.invalidateQueries({ queryKey: quizzesKeys.results() });
	void client.invalidateQueries({ queryKey: libraryKeys.all });
}
export function useAssignments(room: number, filter: AssignmentFilter, enabled: boolean) {
	const { user } = useSession();
	return useQuery({
		refetchOnWindowFocus: 'always',
		meta: { skipGlobalError: true },
		queryKey: keys.list(user?.id ?? 0, room, filter),
		queryFn: ({ signal }) => (room ? api.list(room, filter, signal) : api.mine(filter, signal)),
		enabled: !!user && enabled,
	});
}
export function useAssignment(id: number) {
	const { user } = useSession();
	return useQuery({
		refetchOnWindowFocus: 'always',
		queryKey: keys.detail(user?.id ?? 0, id),
		queryFn: () => api.detail(id),
		enabled: !!id && !!user,
		retry: false,
		staleTime: 0,
	});
}
export function useAssignmentAttempt(id: number, user: number, enabled = true) {
	return useQuery({
		queryKey: keys.take(user, id),
		queryFn: async () => {
			const assignment = await api.detail(id);
			if (!canStart(assignment)) {
				const state = availability(assignment);
				if (state === M.released) throw new Error(M.releasedBlocked);
				if (state === M.closed) throw new Error(M.closedBlocked);
				if (state === M.scheduled) throw new Error(M.scheduledBlocked);
				if (state === M.limit) throw new Error(M.limitBlocked);
				throw new Error(M.blocked);
			}
			const quiz = await api.take(id);
			if (quiz.publishedId !== assignment.publishedId || quiz.id !== assignment.quizId)
				throw new Error(M.wrongVersion);
			return { assignment, quiz };
		},
		enabled: enabled && !!id && !!user,
		retry: false,
		gcTime: 0,
		staleTime: Infinity,
		refetchOnWindowFocus: false,
		refetchOnReconnect: false,
	});
}
export function useSubmissions(id: number, enabled: boolean) {
	const { user } = useSession();
	return useQuery({
		refetchOnWindowFocus: 'always',
		meta: { skipGlobalError: true },
		staleTime: 0,
		retry: false,
		queryKey: keys.submissions(user?.id ?? 0, id),
		queryFn: () => api.submissions(id),
		enabled: enabled && !!id && !!user,
	});
}
export function useGradebook(room: number, enabled: boolean) {
	const { user } = useSession();
	return useQuery({
		refetchOnWindowFocus: 'always',
		meta: { skipGlobalError: true },
		staleTime: 0,
		retry: false,
		queryKey: keys.gradebook(user?.id ?? 0, room),
		queryFn: () => api.gradebook(room),
		enabled: enabled && !!room && !!user,
	});
}
export function useSaveAssignment(room: number, id?: number) {
	const client = useQueryClient();
	return useMutation({
		meta: { skipGlobalError: true },
		mutationFn: ({ quizId, input }: { quizId: number; input: AssignmentInput }) =>
			id ? api.update(id, input) : api.create(room, { quizId, ...input }),
		onSuccess: () => {
			refreshAssignments(client);
			notify.success(id ? M.changed : M.created);
		},
	});
}
export function useAssignmentAction(id: number) {
	const client = useQueryClient();
	return useMutation({
		meta: { skipGlobalError: true },
		mutationFn: (action: 'close' | 'reopen' | 'remove') => api[action](id),
		onSuccess: (_, action) => {
			if (action === 'remove')
				client.removeQueries({
					predicate: (q) =>
						q.queryKey[0] === 'assignments' &&
						q.queryKey[1] === 'detail' &&
						q.queryKey[3] === id,
				});
			refreshAssignments(client);
			notify.success(action === 'remove' ? M.removed : M.changed);
		},
	});
}

export function useCheckAttempt(id: number, expected?: number) {
	return useCallback(async () => {
		if (expected === undefined) throw new Error(M.locked);
		const current = await api.detail(id);
		if (current.myAttemptCount > expected && current.myLatestResultId)
			return current.myLatestResultId;
		if (current.myAttemptCount !== expected || !canStart(current))
			throw new Error(M.locked);
		return null;
	}, [id, expected]);
}

export function useManagedSubmissions(filter: ManagedSubmissionFilter) {
	const { user } = useSession();
	return useQuery({
		queryKey: [...keys.records(user?.id ?? 0), 'managed', filter],
		queryFn: ({ signal }) => api.managed(filter, signal),
		enabled: !!user,
		gcTime: 0,
		staleTime: 0,
		retry: false,
		refetchOnWindowFocus: 'always',
		meta: { skipGlobalError: true },
	});
}
