export interface UserResponse {
	id: number;
	email: string | null;
	userName: string | null;
	displayName: string;
	avatarUrl: string;
	phoneNumber: string | null;
	role: string;
	createdAt: string;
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
