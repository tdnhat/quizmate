import { useMutation, useQueryClient } from '@tanstack/react-query';
import { sessionKeys } from '@/shared/auth/session.queries';
import { useSession } from '@/shared/auth/use-session';
import { notify } from '@/shared/notify';
import { accountApi } from '../api/account.api';
import { PERSONA_MESSAGES, ACCOUNT_TOAST_MESSAGES } from '../configurations/messages.const';
import type {
	ChangePasswordRequest,
	LoginRequest,
	RegisterRequest,
	UpdateProfileRequest,
} from '../models/request/account.request';

export function useLoginMutation() {
	const { setSession } = useSession();

	return useMutation({
		mutationFn: (request: LoginRequest) => accountApi.login(request),
		// The login form shows every failure inline; a toast would repeat it.
		meta: { skipGlobalError: true },
		onSuccess: (user) => {
			setSession(user.token, user);
			notify.success(ACCOUNT_TOAST_MESSAGES.loginSucceeded);
		},
	});
}

export function useRegisterMutation() {
	const { setSession } = useSession();

	return useMutation({
		mutationFn: (request: RegisterRequest) => accountApi.register(request),
		// The register form shows every failure inline; a toast would repeat it.
		meta: { skipGlobalError: true },
		onSuccess: (response) => {
			setSession(response.token);
			notify.success(ACCOUNT_TOAST_MESSAGES.registerSucceeded);
		},
	});
}

export function useUpdateProfileMutation() {
	const queryClient = useQueryClient();

	return useMutation({
		meta: { skipGlobalError: true },
		mutationFn: (request: UpdateProfileRequest) => accountApi.updateProfile(request),
		onSuccess: () => {
			notify.success(ACCOUNT_TOAST_MESSAGES.profileUpdated);
			void queryClient.invalidateQueries({ queryKey: sessionKeys.me() });
		},
	});
}

export function useUploadAvatarMutation() {
	const queryClient = useQueryClient();

	return useMutation({
		meta: { skipGlobalError: true },
		mutationFn: (file: File) => accountApi.uploadAvatar(file),
		onSuccess: () => {
			notify.success(ACCOUNT_TOAST_MESSAGES.avatarUploaded);
			void queryClient.invalidateQueries({ queryKey: sessionKeys.me() });
		},
	});
}

export function useDeleteAvatarMutation() {
	const queryClient = useQueryClient();

	return useMutation({
		meta: { skipGlobalError: true },
		mutationFn: () => accountApi.deleteAvatar(),
		onSuccess: () => {
			notify.success(ACCOUNT_TOAST_MESSAGES.avatarDeleted);
			void queryClient.invalidateQueries({ queryKey: sessionKeys.me() });
		},
	});
}

export function useChangePasswordMutation() {
	const { setSession } = useSession();

	return useMutation({
		meta: { skipGlobalError: true },
		mutationFn: (request: ChangePasswordRequest) => accountApi.changePassword(request),
		onSuccess: (user) => {
			setSession(user.token, user);
			notify.success(ACCOUNT_TOAST_MESSAGES.passwordChanged);
		},
	});
}

export function useActivatePersonaMutation() {
	const { setSession } = useSession();
	return useMutation({
		meta: { skipGlobalError: true },
		mutationFn: accountApi.activatePersona,
		onSuccess: (user) => {
			setSession(user.token, user);
			notify.success(PERSONA_MESSAGES.saved);
		},
	});
}

function useAccountChange<T>(mutationFn: (request: T) => Promise<void>, personaChanged = false) {
	const client = useQueryClient();
	return useMutation({
		meta: { skipGlobalError: true },
		mutationFn,
		onSuccess: async () => {
			if (personaChanged) {
				client.removeQueries({ predicate: (q) => q.queryKey[0] !== sessionKeys.all[0] });
			}
			await client.invalidateQueries({ queryKey: sessionKeys.me() });
			notify.success(PERSONA_MESSAGES.saved);
		},
	});
}
export function useDefaultPersonaMutation() {
	return useAccountChange(accountApi.setDefaultPersona, true);
}
export function useStudentProfileMutation() {
	return useAccountChange(accountApi.updateStudentProfile);
}
export function useTeacherProfileMutation() {
	return useAccountChange(accountApi.updateTeacherProfile);
}
