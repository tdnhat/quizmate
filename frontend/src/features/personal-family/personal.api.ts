import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { httpClient } from '@/shared/api/http-client';
import type { PagingResult, QuizSummaryItem } from '@/features/discover/discover.types';

export interface LinkedChildItem {
	linkId: number;
	studentId: number;
	displayName: string;
	userName?: string | null;
	email?: string | null;
	isManagedChild: boolean;
	linkedAt: string;
}

export interface LinkedParentItem {
	linkId: number;
	parentId: number;
	displayName: string;
	email?: string | null;
	linkedAt: string;
}

export interface FamilyInviteCodeResponse {
	inviteCode: string;
	expiresAt: string;
}

export interface ParentChildDashboardData {
	studentId: number;
	studentDisplayName: string;
	totalAttempts?: number;
	averageScore?: number;
	streakDays?: number;
	completedThisWeek?: number;
}

export interface WeeklyDigestItem {
	id: number;
	studentId?: number;
	studentDisplayName?: string;
	weekStartUtc: string;
	weekEndUtc: string;
	summary?: string | null;
	isRead: boolean;
	createdAt: string;
}

export function useSavedQuizzesQuery() {
	return useQuery({
		queryKey: ['saved-quizzes'],
		queryFn: async () => {
			const res = await httpClient.get<PagingResult<QuizSummaryItem>>('/saved-quizzes', {
				params: { pageNumber: 1, pageSize: 40 },
			});
			return res.data;
		},
	});
}

export function useUpdateProfileMutation() {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: async (payload: { displayName: string; phoneNumber?: string | null }) => {
			await httpClient.put('/auth/me', payload);
		},
		onSuccess: () => {
			void queryClient.invalidateQueries({ queryKey: ['session', 'me'] });
		},
	});
}

export function useChangePasswordMutation() {
	return useMutation({
		mutationFn: async (payload: {
			currentPassword: string;
			newPassword: string;
			confirmPassword: string;
		}) => {
			await httpClient.post('/auth/me/change-password', payload);
		},
	});
}

export function useLinkedChildrenQuery(enabled: boolean) {
	return useQuery({
		queryKey: ['family-children'],
		enabled,
		queryFn: async () => {
			const res = await httpClient.get<LinkedChildItem[]>('/family/children');
			return res.data;
		},
	});
}

export function useLinkedParentsQuery(enabled: boolean) {
	return useQuery({
		queryKey: ['family-parents'],
		enabled,
		queryFn: async () => {
			const res = await httpClient.get<LinkedParentItem[]>('/family/parents');
			return res.data;
		},
	});
}

export function useCreateInviteCodeMutation() {
	return useMutation({
		mutationFn: async () => {
			const res = await httpClient.post<FamilyInviteCodeResponse>('/family/invite-codes');
			return res.data;
		},
	});
}

export function useAcceptInviteCodeMutation() {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: async (code: string) => {
			const res = await httpClient.post('/family/links/accept', { inviteCode: code });
			return res.data;
		},
		onSuccess: () => {
			void queryClient.invalidateQueries({ queryKey: ['family-parents'] });
		},
	});
}

export function useCreateManagedChildMutation() {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: async (payload: {
			displayName: string;
			username: string;
			password: string;
		}) => {
			const res = await httpClient.post('/family/children', payload);
			return res.data;
		},
		onSuccess: () => {
			void queryClient.invalidateQueries({ queryKey: ['family-children'] });
		},
	});
}

export function useRevokeFamilyLinkMutation() {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: async (linkId: number) => {
			await httpClient.delete(`/family/links/${linkId}`);
		},
		onSuccess: () => {
			void queryClient.invalidateQueries({ queryKey: ['family-children'] });
			void queryClient.invalidateQueries({ queryKey: ['family-parents'] });
		},
	});
}

export function useResetChildPasswordMutation() {
	return useMutation({
		mutationFn: async ({ studentId, newPassword }: { studentId: number; newPassword: string }) => {
			await httpClient.post(`/family/children/${studentId}/reset-password`, { newPassword });
		},
	});
}

export function useUpgradeChildMutation() {
	return useMutation({
		mutationFn: async ({ studentId, email }: { studentId: number; email: string }) => {
			await httpClient.post(`/family/children/${studentId}/upgrade`, { email });
		},
	});
}

export function useChildDashboardQuery(studentId: number | null) {
	return useQuery({
		queryKey: ['child-dashboard', studentId],
		enabled: Boolean(studentId),
		queryFn: async () => {
			const res = await httpClient.get<ParentChildDashboardData>(
				`/analytics/children/${studentId}/dashboard`,
			);
			return res.data;
		},
	});
}

export function useWeeklyDigestsQuery(enabled: boolean) {
	return useQuery({
		queryKey: ['weekly-digests-mine'],
		enabled,
		queryFn: async () => {
			const res = await httpClient.get<PagingResult<WeeklyDigestItem>>(
				'/analytics/weekly-digests/mine',
				{ params: { pageNumber: 1, pageSize: 20 } },
			);
			return res.data;
		},
	});
}

export function useMarkDigestReadMutation() {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: async (digestId: number) => {
			await httpClient.post(`/analytics/weekly-digests/${digestId}/read`);
		},
		onSuccess: () => {
			void queryClient.invalidateQueries({ queryKey: ['weekly-digests-mine'] });
		},
	});
}
