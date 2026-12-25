import { useCallback } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { httpClient } from '@/shared/api/http-client';
import { resolveAppRole, type AppRole } from '@/shared/constants/enums';
import { realtimeClient } from '@/shared/realtime/realtime-client';
import { sessionKeys, type SessionUser, useSessionQuery } from './session.queries';
import { clearAccessToken, getAccessToken, setAccessToken } from './token-storage';

function resolveAvailableRoles(user: SessionUser | null): AppRole[] {
	if (!user) return [];
	if (user.role === 'Admin') return ['Admin'];
	const rawList =
		user.personas && user.personas.length > 0 ? user.personas : [user.defaultPersona ?? user.role];
	const unique = new Set<AppRole>();
	for (const entry of rawList) {
		// User is the base identity role, not an activated Student persona.
		if (entry === 'Student' || entry === 'Teacher' || entry === 'Parent') unique.add(entry);
	}
	return unique.size ? Array.from(unique) : [resolveAppRole(user.defaultPersona ?? user.role)];
}

export function useSession() {
	const queryClient = useQueryClient();
	const token = getAccessToken();
	const { data: user, isLoading, isFetching, isPaused } = useSessionQuery();

	const resolvedUser = token ? (user ?? null) : null;
	const availableRoles = resolveAvailableRoles(resolvedUser);
	const activeRole: AppRole = resolveAppRole(
		resolvedUser?.role === 'Admin'
			? 'Admin'
			: (resolvedUser?.defaultPersona ?? resolvedUser?.role),
	);

	const setSession = useCallback(
		(nextToken: string, nextUser?: SessionUser | null) => {
			setAccessToken(nextToken);
			queryClient.setQueryData(sessionKeys.me(), nextUser ?? null);
			void queryClient.invalidateQueries({ queryKey: sessionKeys.me() });
		},
		[queryClient],
	);

	const clearSession = useCallback(() => {
		clearAccessToken();
		void realtimeClient.disconnect().catch(() => {
			// Ignore close errors during sign-out
		});
		queryClient.setQueryData(sessionKeys.me(), null);
		queryClient.removeQueries();
		queryClient.getMutationCache().clear();
	}, [queryClient]);

	const switchRole = useCallback(
		async (nextRole: AppRole) => {
			if (!resolvedUser || nextRole === 'Admin') return;
			await httpClient.patch('/auth/me/default-persona', { persona: { Student: 0, Teacher: 1, Parent: 2 }[nextRole] });
			queryClient.setQueryData<SessionUser | null>(sessionKeys.me(), (prev) =>
				prev ? { ...prev, defaultPersona: nextRole } : prev,
			);
			await queryClient.invalidateQueries({
				predicate: (query) => query.queryKey[0] !== sessionKeys.all[0],
			});
		},
		[queryClient, resolvedUser],
	);

	return {
		user: resolvedUser,
		token,
		activeRole,
		availableRoles,
		isAuthenticated: Boolean(token && resolvedUser),
		isLoading: Boolean(token) && (isLoading || isFetching) && !resolvedUser,
		isSessionPaused: Boolean(token) && isPaused && !resolvedUser,
		setSession,
		clearSession,
		switchRole,
	};
}
