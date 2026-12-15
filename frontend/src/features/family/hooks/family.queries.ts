import { useMutation, useQuery, useQueryClient, type QueryClient } from '@tanstack/react-query';
import { isApiError } from '@/shared/api/api-error';
import { realtimeClient } from '@/shared/api/realtime/realtime-client';
import { sessionKeys } from '@/shared/auth/session.queries';
import { familyApi as api } from '../api/family.api';
import type { ListWeeklyDigestsRequest } from '../models/request/list-weekly-digests.request';
import type { Action } from '../configurations/family.schema';
import { familyKeys as keys } from './family.keys';

const sensitive = {
	meta: { skipGlobalError: true },
	gcTime: 0,
	staleTime: 0,
	retry: false,
	refetchOnWindowFocus: 'always',
} as const;
const command = { gcTime: 0, retry: false, meta: { skipGlobalError: true } } as const;
export function lostAccess(error: unknown) {
	return isApiError(error) && [401, 403, 404].includes(error.status);
}
export function forgetReports(client: QueryClient, user: number) {
	client.removeQueries({ queryKey: keys.reports(user) });
	void client.invalidateQueries({ queryKey: keys.children(user) });
}
/** Link changes arrive as AccessChanged pushes, so the lists poll only while the realtime connection is down. */
export const LINKS_POLL_MS = 30000;
export const pollLinksWhileOffline = () => (realtimeClient.connectionId ? false : LINKS_POLL_MS);

export function useLinks(user: number, parent: boolean, student: boolean) {
	const children = useQuery({
		...sensitive,
		queryKey: keys.children(user),
		queryFn: ({ signal }) => api.children(signal),
		enabled: parent,
		refetchInterval: pollLinksWhileOffline,
	});
	const parents = useQuery({
		...sensitive,
		queryKey: keys.parents(user),
		queryFn: ({ signal }) => api.parents(signal),
		enabled: student,
		refetchInterval: pollLinksWhileOffline,
	});
	return { children, parents };
}
export function useInvite() {
	return useMutation({ ...command, mutationFn: api.invite });
}
export function useRevoke(user: number) {
	const client = useQueryClient();
	return useMutation({
		...command,
		mutationFn: api.revoke,
		onSettled: (_, error) => {
			if (!error || lostAccess(error)) {
				client.removeQueries({ queryKey: keys.reports(user) });
				void client.invalidateQueries({ queryKey: keys.account(user) });
			}
		},
	});
}
export function useFamilyAction(user: number, studentId: number) {
	const client = useQueryClient();
	return useMutation({
		...command,
		mutationFn: (v: Action) => {
			switch (v.kind) {
				case 'create':
					return api.create({
						username: v.username,
						displayName: v.displayName,
						password: v.password,
					});
				case 'accept':
					return api.accept(v.inviteCode);
				case 'upgrade':
					return api.upgrade(studentId, v.email);
				case 'reset':
					return api.reset(studentId, v.newPassword);
			}
		},
		onError: (error, v) => {
			if ((v.kind === 'reset' || v.kind === 'upgrade') && lostAccess(error))
				forgetReports(client, user);
		},
		onSuccess: () => {
			void client.invalidateQueries({ queryKey: keys.account(user) });
		},
	});
}
export function useCompleteUpgrade(token: string) {
	const client = useQueryClient();
	return useMutation({
		...command,
		mutationFn: (newPassword: string) => api.complete(token, newPassword),
		onSuccess: () => {
			void client.invalidateQueries({ queryKey: keys.all });
			void client.invalidateQueries({ queryKey: sessionKeys.me() });
		},
	});
}
export function useDashboard(user: number, id: number) {
	return useQuery({
		...sensitive,
		queryKey: keys.dashboard(user, id),
		queryFn: ({ signal }) => api.dashboard(id, signal),
		enabled: !!id,
	});
}
export function useDigests(user: number, f: ListWeeklyDigestsRequest) {
	const client = useQueryClient();
	const list = useQuery({
		...sensitive,
		queryKey: keys.digests(user, f),
		queryFn: ({ signal }) => api.digests(f, signal),
	});
	const read = useMutation({
		...command,
		mutationFn: api.read,
		onSuccess: () => client.invalidateQueries({ queryKey: keys.reports(user) }),
	});
	return { list, read };
}
