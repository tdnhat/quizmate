import type { SessionUser } from '@/shared/auth/session.queries';
export interface UserResponse extends SessionUser {
	token: string;
}

export interface RegisterResponse {
	username: string;
	email: string;
	token: string;
}

export interface AvatarResponse {
	avatarUrl: string;
}
