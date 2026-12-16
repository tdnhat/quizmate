import { useQuery } from '@tanstack/react-query';
import { ACCOUNT_ENDPOINTS } from '@/config/api-endpoints';
import { httpClient } from '@/shared/api/http-client';
import { getAccessToken } from './token-storage';

export interface SessionUser {
	personas?: string[];
	defaultPersona?: string;
	isManagedChild?: boolean;
	preferredLocale?: string;
	studentProfile?: {
		educationStage: import('@/shared/types/enums').EducationStage | null;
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
	id: number;
	email: string | null;
	userName: string | null;
	displayName: string;
	avatarUrl: string;
	phoneNumber: string | null;
	role: string;
	createdAt: string;
	token?: string;
}

export const sessionKeys = {
	all: ['session'] as const,
	me: () => [...sessionKeys.all, 'me'] as const,
};

export async function fetchCurrentUser(): Promise<SessionUser> {
	const response = await httpClient.get<SessionUser>(ACCOUNT_ENDPOINTS.me);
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
