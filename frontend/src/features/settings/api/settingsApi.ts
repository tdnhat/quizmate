import { api } from "@/api";
import { User } from "@/types/user";

/** The signed-in profile with a fresh token. */
export type ChangePasswordResponse = User & { token: string };

export interface UpdateProfileData {
  displayName?: string;
  userName?: string;
  email?: string;
  phoneNumber?: string;
}

export interface ChangePasswordData {
  currentPassword: string;
  newPassword: string;
  confirmPassword: string;
}

export interface AvatarResponse {
  avatarUrl: string;
}

export const settingsApi = {
  updateProfile: async (data: UpdateProfileData) => {
    const response = await api.put<number>("/auth/me", data);
    return response.data;
  },
  
  /** Returns the profile with a fresh token; every token issued before the change is revoked. */
  changePassword: async (data: ChangePasswordData) => {
    const response = await api.post<ChangePasswordResponse>("/auth/me/change-password", data);
    return response.data;
  },
  
  uploadAvatar: async (formData: FormData) => {
    const response = await api.post<AvatarResponse>("/auth/me/avatar", formData, {
      headers: {
        "Content-Type": "multipart/form-data",
      },
    });
    return response.data;
  },
  
  deleteAvatar: async () => {
    const response = await api.delete<AvatarResponse>("/auth/me/avatar");
    return response.data;
  }
};
