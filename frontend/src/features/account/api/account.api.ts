import { ACCOUNT_ENDPOINTS } from '@/config/api-endpoints';
import { httpClient } from '@/shared/api/http-client';
import type {
	StudentProfileRequest,
	TeacherProfileRequest,
	ChangePasswordRequest,
	LoginRequest,
	RegisterRequest,
	UpdateProfileRequest,
} from '../models/request/account.request';
import type {
	AvatarResponse,
	RegisterResponse,
	UserResponse,
} from '../models/response/account.response';

export const accountApi = {
	async activatePersona(persona: number) {
		const response = await httpClient.post<UserResponse>(ACCOUNT_ENDPOINTS.activatePersona, {
			persona,
		});
		return response.data;
	},
	async setDefaultPersona(persona: number) {
		await httpClient.patch<void>(ACCOUNT_ENDPOINTS.defaultPersona, { persona });
	},
	async updateStudentProfile(request: StudentProfileRequest) {
		await httpClient.put<void>(ACCOUNT_ENDPOINTS.studentProfile, request);
	},
	async updateTeacherProfile(request: TeacherProfileRequest) {
		await httpClient.put<void>(ACCOUNT_ENDPOINTS.teacherProfile, request);
	},
	async getMe(): Promise<UserResponse> {
		const response = await httpClient.get<UserResponse>(ACCOUNT_ENDPOINTS.me);
		return response.data;
	},

	async updateProfile(request: UpdateProfileRequest): Promise<number> {
		const response = await httpClient.put<number>(ACCOUNT_ENDPOINTS.me, request);
		return response.data;
	},

	async uploadAvatar(file: File): Promise<AvatarResponse> {
		const formData = new FormData();
		formData.append('file', file);
		const response = await httpClient.post<AvatarResponse>(ACCOUNT_ENDPOINTS.avatar, formData, {
			headers: { 'Content-Type': 'multipart/form-data' },
		});
		return response.data;
	},

	async deleteAvatar(): Promise<void> {
		await httpClient.delete(ACCOUNT_ENDPOINTS.avatar);
	},

	async register(request: RegisterRequest): Promise<RegisterResponse> {
		const response = await httpClient.post<RegisterResponse>(
			ACCOUNT_ENDPOINTS.register,
			request,
			{ authMode: 'none' },
		);
		return response.data;
	},

	async login(request: LoginRequest): Promise<UserResponse> {
		const response = await httpClient.post<UserResponse>(ACCOUNT_ENDPOINTS.login, request, {
			authMode: 'none',
		});
		return response.data;
	},

	async changePassword(request: ChangePasswordRequest): Promise<UserResponse> {
		const response = await httpClient.post<UserResponse>(
			ACCOUNT_ENDPOINTS.changePassword,
			request,
		);
		return response.data;
	},
};
