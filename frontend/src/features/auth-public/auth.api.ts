import { httpClient } from '@/shared/api/http-client';
import type { SessionUser } from '@/shared/auth/session.queries';
import type { AppRole } from '@/shared/constants/enums';

export interface LoginPayload {
	identifier: string;
	password: string;
}

export interface LoginResponse extends SessionUser {
	token: string;
}

export interface RegisterPayload {
	username: string;
	email: string;
	password: string;
	confirmPassword: string;
	personas: Exclude<AppRole, 'Admin'>[];
	defaultPersona: Exclude<AppRole, 'Admin'>;
	preferredLocale: string;
}

export interface RegisterResponse {
	id?: number;
	token?: string;
	user?: SessionUser;
	message?: string;
}

export interface CompleteUpgradePayload {
	token: string;
	newPassword: string;
}

export interface UpdateStudentProfilePayload {
	educationStage?: string | null;
	curriculumId?: number | null;
	gradeId?: number | null;
	learningGoal?: string | null;
	favoriteSubjectIds?: number[] | null;
	onboardingDismissed?: boolean;
}

export interface PublicSubjectSummary {
	id: number;
	name: string;
	slug: string;
	description?: string | null;
}

export async function loginApi(payload: LoginPayload): Promise<LoginResponse> {
	const res = await httpClient.post<LoginResponse>(
		'/auth/login',
		{ identifier: payload.identifier, password: payload.password },
		{ authMode: 'none' },
	);
	return res.data;
}

export async function registerApi(payload: RegisterPayload): Promise<RegisterResponse> {
	const res = await httpClient.post<RegisterResponse>('/auth/register', payload, {
		authMode: 'none',
	});
	return res.data;
}

export async function completeManagedUpgradeApi(payload: CompleteUpgradePayload): Promise<void> {
	await httpClient.post('/auth/complete-managed-upgrade', payload, { authMode: 'none' });
}

export async function updateStudentProfileApi(payload: UpdateStudentProfilePayload): Promise<void> {
	await httpClient.put('/auth/me/student-profile', payload);
}

export async function fetchFeaturedSubjects(): Promise<PublicSubjectSummary[]> {
	const res = await httpClient.get<{ items: PublicSubjectSummary[] }>('/subjects', {
		params: { page: 1, pageSize: 6 },
		authMode: 'none',
	});
	return res.data.items ?? [];
}
