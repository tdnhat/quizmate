import { z } from 'zod';
import {
	ACCOUNT_LOGIN_MESSAGES,
	ACCOUNT_REGISTER_MESSAGES,
	ACCOUNT_SETTINGS_MESSAGES,
} from './messages.const';

export const loginSchema = z.object({
	email: z
		.string()
		.trim()
		.min(1, ACCOUNT_LOGIN_MESSAGES.validation.emailRequired)
		.email(ACCOUNT_LOGIN_MESSAGES.validation.emailInvalid),
	password: z.string().min(1, ACCOUNT_LOGIN_MESSAGES.validation.passwordRequired),
});

export type LoginFormValues = z.infer<typeof loginSchema>;

export const registerSchema = z
	.object({
		username: z
			.string()
			.trim()
			.min(3, ACCOUNT_REGISTER_MESSAGES.validation.usernameMin)
			.max(30, ACCOUNT_REGISTER_MESSAGES.validation.usernameMax),
		email: z
			.string()
			.trim()
			.min(1, ACCOUNT_REGISTER_MESSAGES.validation.emailRequired)
			.email(ACCOUNT_REGISTER_MESSAGES.validation.emailInvalid),
		password: z.string().min(8, ACCOUNT_REGISTER_MESSAGES.validation.passwordMin),
		confirmPassword: z
			.string()
			.min(1, ACCOUNT_REGISTER_MESSAGES.validation.confirmPasswordRequired),
	})
	.refine((data) => data.password === data.confirmPassword, {
		message: ACCOUNT_REGISTER_MESSAGES.validation.passwordsMismatch,
		path: ['confirmPassword'],
	});

export type RegisterFormValues = z.infer<typeof registerSchema>;

export const profileSchema = z.object({
	displayName: z
		.string()
		.trim()
		.min(1, ACCOUNT_SETTINGS_MESSAGES.validation.displayNameRequired),
	userName: z
		.string()
		.trim()
		.min(1, ACCOUNT_SETTINGS_MESSAGES.validation.usernameRequired),
	email: z
		.string()
		.trim()
		.email(ACCOUNT_SETTINGS_MESSAGES.validation.emailInvalid),
	phoneNumber: z.string().trim().default(''),
});

export type ProfileFormValues = z.infer<typeof profileSchema>;

export const changePasswordSchema = z
	.object({
		currentPassword: z
			.string()
			.min(1, ACCOUNT_SETTINGS_MESSAGES.validation.currentPasswordRequired),
		newPassword: z
			.string()
			.min(8, ACCOUNT_SETTINGS_MESSAGES.validation.newPasswordMin),
		confirmPassword: z.string().min(1, ACCOUNT_SETTINGS_MESSAGES.validation.newPasswordMin),
	})
	.refine((data) => data.newPassword === data.confirmPassword, {
		message: ACCOUNT_SETTINGS_MESSAGES.validation.passwordsMismatch,
		path: ['confirmPassword'],
	});

export type ChangePasswordFormValues = z.infer<typeof changePasswordSchema>;
