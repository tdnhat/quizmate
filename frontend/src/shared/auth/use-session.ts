import { useCallback } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { sessionKeys, type SessionUser, useSessionQuery } from './session.queries';
import { clearAccessToken, getAccessToken, setAccessToken } from './token-storage';

export function useSession() {
	const queryClient = useQueryClient();
	const token = getAccessToken();
	const { data: user, isLoading, isFetching } = useSessionQuery();

	const setSession = useCallback(
		(nextToken: string, nextUser?: SessionUser | null) => {
			setAccessToken(nextToken);
			if (nextUser) {
				queryClient.setQueryData(sessionKeys.me(), nextUser);
			}
			void queryClient.invalidateQueries({ queryKey: sessionKeys.me() });
		},
		[queryClient],
	);

	const clearSession = useCallback(() => {
		clearAccessToken();
		queryClient.setQueryData(sessionKeys.me(), null);
		queryClient.removeQueries({ queryKey: sessionKeys.all });
	}, [queryClient]);

	const resolvedUser = token ? (user ?? null) : null;

	return {
		user: resolvedUser,
		token,
		isAuthenticated: Boolean(token && resolvedUser),
		isLoading: Boolean(token) && (isLoading || isFetching) && !resolvedUser,
		setSession,
		clearSession,
	};
}
