import { useMutation, useQueryClient } from '@tanstack/react-query';
import { settingsApi, UpdateProfileData, ChangePasswordData, AvatarResponse } from '../api/settingsApi';
import { authApi } from '@/features/auth/api';
import { getLocalStorageItem } from '@/utils/local-storage';
import { toast } from 'react-hot-toast';

export const useSettingsMutations = () => {
  const queryClient = useQueryClient();

  const updateProfileMutation = useMutation<number, Error, UpdateProfileData>({
    mutationFn: settingsApi.updateProfile,
    onSuccess: async (userId) => {
      const token = getLocalStorageItem('token');
      if (!token) {
        return;
      }

      try {
        const updatedUser = await authApi.getCurrentUser();
        if (updatedUser.id === userId && getLocalStorageItem('token') === token) {
          queryClient.setQueryData(['auth'], updatedUser);
          toast.success('Profile updated successfully');
        }
      } catch (error) {
        console.error('Failed to refresh profile:', error);
        toast.error('Profile saved. Refresh the page to see the updated profile.');
      }
    },
  });

  const changePasswordMutation = useMutation<number, Error, ChangePasswordData>({
    mutationFn: settingsApi.changePassword,
  });

  const uploadAvatarMutation = useMutation<AvatarResponse, Error, FormData>({
    mutationFn: settingsApi.uploadAvatar,
  });

  const deleteAvatarMutation = useMutation<AvatarResponse, Error, void>({
    mutationFn: settingsApi.deleteAvatar,
  });

  return {
    updateProfileMutation,
    changePasswordMutation,
    uploadAvatarMutation,
    deleteAvatarMutation,
  };
};
