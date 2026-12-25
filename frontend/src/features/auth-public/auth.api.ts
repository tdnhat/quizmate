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
	gradeId: number;
	curriculumId: number;
	educationStage: string;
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
	const persona = { Student: 0, Teacher: 1, Parent: 2 };
	const res = await httpClient.post<RegisterResponse>('/auth/register', {
		...payload,
		personas: payload.personas.map((role) => persona[role]),
		defaultPersona: persona[payload.defaultPersona],
	}, {
		authMode: 'none',
	});
	return res.data;
}

export async function completeManagedUpgradeApi(payload: CompleteUpgradePayload): Promise<void> {
	await httpClient.post('/auth/complete-managed-upgrade', payload, { authMode: 'none' });
}

export async function updateStudentProfileApi(payload: UpdateStudentProfilePayload): Promise<void> {
	const stages: Record<string, number> = { Primary: 0, LowerSecondary: 1, UpperSecondary: 2, HigherEd: 3, Professional: 4 };
	await httpClient.put('/auth/me/student-profile', {
		...payload,
		educationStage: payload.educationStage ? stages[payload.educationStage] : payload.educationStage,
	});
}

export async function fetchFeaturedSubjects(): Promise<PublicSubjectSummary[]> {
	const res = await httpClient.get<{ items: PublicSubjectSummary[] }>('/subjects', {
		params: { page: 1, pageSize: 6 },
		authMode: 'none',
	});
	return res.data.items ?? [];
}
