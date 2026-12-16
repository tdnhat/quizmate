export interface LoginRequest {
	identifier: string;
	password: string;
}

export interface RegisterRequest {
	personas: number[];
	defaultPersona: number;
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

export interface StudentProfileRequest {
	educationStage: number | null;
	curriculumId: number | null;
	gradeId: number | null;
	learningGoal: string | null;
	favoriteSubjectIds?: number[];
	onboardingDismissed?: boolean;
}
export interface TeacherProfileRequest {
	bio: string | null;
	specialization: string | null;
	organizationName: string | null;
}
