import { useMutation, useQueryClient } from '@tanstack/react-query';
import { sessionKeys } from '@/shared/auth/session.queries';
import { useSession } from '@/shared/auth/use-session';
import { notify } from '@/shared/notify';
import { accountApi } from '../api/account.api';
import { ACCOUNT_TOAST_MESSAGES } from '../configurations/messages.const';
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
		mutationFn: (request: ChangePasswordRequest) => accountApi.changePassword(request),
		onSuccess: (user) => {
			setSession(user.token, user);
			notify.success(ACCOUNT_TOAST_MESSAGES.passwordChanged);
		},
	});
}
