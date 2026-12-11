import { User } from '@/types/user';
import { createContext, ReactNode, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import { useSession } from '@/shared/auth/use-session';
import type { SessionUser } from '@/shared/auth/session.queries';
import { useAuthMutations } from '../hooks/useAuthMutations';

interface AuthContextType {
	user: User | null;
	isAuthenticated: boolean;
	isLoading: boolean;
	token: string | undefined;
	returnUrl: string | undefined;
	login: (email: string, password: string, redirectUrl?: string) => Promise<void>;
	register: (
		username: string,
		email: string,
		password: string,
		confirmPassword: string,
		redirectUrl?: string,
	) => Promise<void>;
	logout: () => void;
}

export const AuthContext = createContext<AuthContextType>({
	user: null,
	isAuthenticated: false,
	isLoading: true,
	token: undefined,
	returnUrl: undefined,
	login: async () => {},
	register: async () => {},
	logout: () => {},
});

interface AuthProviderProps {
	children: ReactNode;
}

function toLegacyUser(sessionUser: SessionUser | null): User | null {
	if (!sessionUser) return null;
	return {
		id: sessionUser.id,
		email: sessionUser.email ?? '',
		avatarUrl: sessionUser.avatarUrl,
		userName: sessionUser.userName ?? '',
		displayName: sessionUser.displayName,
		phoneNumber: sessionUser.phoneNumber ?? '',
		role: sessionUser.role,
		savedQuizzes: [],
		completedQuizzes: [],
		createdQuizzes: [],
	};
}

export const AuthProvider = ({ children }: AuthProviderProps) => {
	const navigate = useNavigate();
	const queryClient = useQueryClient();
	const { user: sessionUser, isAuthenticated, isLoading, token, setSession, clearSession } =
		useSession();
	const { loginMutation, registerMutation } = useAuthMutations();

	const legacyUser = useMemo(() => toLegacyUser(sessionUser), [sessionUser]);

	const contextValue = useMemo<AuthContextType>(
		() => ({
			user: legacyUser,
			isAuthenticated,
			isLoading,
			token: token ?? undefined,
			returnUrl: undefined,
			login: async (email: string, password: string, redirectUrl?: string) => {
				const result = (await loginMutation.mutateAsync({
					email,
					password,
					redirectUrl,
				})) as unknown as { token: string; user?: SessionUser } & Partial<SessionUser>;

				const nextUser = result.user ?? (result.id ? (result as SessionUser) : undefined);
				setSession(result.token, nextUser);
				await queryClient.invalidateQueries({ queryKey: ['auth'] });

				const targetUrl = redirectUrl || '/home';
				navigate(targetUrl, { replace: true });
			},
			register: async (
				username: string,
				email: string,
				password: string,
				confirmPassword: string,
				redirectUrl?: string,
			) => {
				const result = (await registerMutation.mutateAsync({
					username,
					email,
					password,
					confirmPassword,
					redirectUrl,
				})) as unknown as { token: string; user?: SessionUser } & Partial<SessionUser>;

				const nextUser = result.user ?? (result.id ? (result as SessionUser) : undefined);
				setSession(result.token, nextUser);
				await queryClient.invalidateQueries({ queryKey: ['auth'] });

				const targetUrl = redirectUrl || '/home';
				navigate(targetUrl, { replace: true });
			},
			logout: () => {
				clearSession();
				queryClient.removeQueries({ queryKey: ['auth'] });
				navigate('/login', { replace: true });
			},
		}),
		[
			legacyUser,
			isAuthenticated,
			isLoading,
			token,
			loginMutation,
			registerMutation,
			setSession,
			clearSession,
			queryClient,
			navigate,
		],
	);

	return <AuthContext.Provider value={contextValue}>{children}</AuthContext.Provider>;
};
