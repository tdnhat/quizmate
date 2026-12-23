import { realtimeClient } from '@/shared/api/realtime/realtime-client';
import { useCallback } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { sessionKeys, type SessionUser, useSessionQuery } from './session.queries';
import { clearAccessToken, getAccessToken, setAccessToken } from './token-storage';

export function useSession() {
	const queryClient = useQueryClient();
	const token = getAccessToken();
	const { data: user, isLoading, isFetching, isPaused } = useSessionQuery();

	const setSession = useCallback(
		(nextToken: string, nextUser?: SessionUser | null) => {
			const previous = queryClient.getQueryData<SessionUser>(sessionKeys.me());
			if (
				!nextUser || previous?.id !== nextUser.id ||
				previous?.defaultPersona !== nextUser.defaultPersona ||
				previous?.role !== nextUser.role ||
				previous?.personas?.join() !== nextUser.personas?.join()
			)
				queryClient.removeQueries({
					predicate: (q) => q.queryKey[0] !== sessionKeys.all[0],
				});
			void queryClient.cancelQueries({ queryKey: sessionKeys.me() });
			setAccessToken(nextToken);
			queryClient.setQueryData(sessionKeys.me(), nextUser ?? null);
			void queryClient.invalidateQueries({ queryKey: sessionKeys.me() });
		},
		[queryClient],
	);

	const clearSession = useCallback(() => {
		clearAccessToken();
		void realtimeClient.disconnect().catch(() => {
			// Session data is cleared even if the socket has already closed.
		});
		queryClient.setQueryData(sessionKeys.me(), null);
		queryClient.removeQueries();
		queryClient.getMutationCache().clear();
	}, [queryClient]);

	const resolvedUser = token ? (user ?? null) : null;

	return {
		user: resolvedUser,
		token,
		isAuthenticated: Boolean(token && resolvedUser),
		isLoading: Boolean(token) && (isLoading || isFetching) && !resolvedUser,
		isSessionPaused: Boolean(token) && isPaused && !resolvedUser,
		setSession,
		clearSession,
	};
}
