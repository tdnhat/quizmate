import { useQuery } from '@tanstack/react-query';
import { httpClient } from '@/shared/api/http-client';
import { getAccessToken } from './token-storage';

export interface SessionUser {
	id: number;
	email: string | null;
	userName: string | null;
	displayName: string;
	avatarUrl: string;
	phoneNumber: string | null;
	role: string;
	personas?: string[];
	defaultPersona?: string;
	isManagedChild?: boolean;
	preferredLocale?: string;
	createdAt: string;
	studentProfile?: {
		educationStage: string | null;
		curriculumId: number | null;
		gradeId: number | null;
		learningGoal: string | null;
		favoriteSubjectIds?: number[] | null;
		onboardingDismissed?: boolean;
	} | null;
	teacherProfile?: {
		bio: string | null;
		specialization: string | null;
		organizationName: string | null;
	} | null;
}

export const sessionKeys = {
	all: ['session'] as const,
	me: () => [...sessionKeys.all, 'me'] as const,
};

export async function fetchCurrentUser(): Promise<SessionUser> {
	const response = await httpClient.get<SessionUser>('/auth/me');
	return response.data;
}

export function useSessionQuery() {
	const hasToken = Boolean(getAccessToken());
	return useQuery({
		queryKey: sessionKeys.me(),
		queryFn: fetchCurrentUser,
		enabled: hasToken,
		retry: false,
	});
}
