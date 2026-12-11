export interface LoginRequest {
	email: string;
	password: string;
}

export interface RegisterRequest {
	username: string;
	email: string;
	password: string;
	confirmPassword: string;
}

export interface UpdateProfileRequest {
	displayName?: string | null;
	email?: string | null;
	userName?: string | null;
	phoneNumber?: string | null;
}

export interface ChangePasswordRequest {
	currentPassword: string;
	newPassword: string;
	confirmPassword: string;
}
