import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { httpClient } from '@/shared/api/http-client';
import type { PagingResult } from '@/features/discover/discover.types';

export interface TeacherDashboardData {
	activeClassCount: number;
	totalStudents: number;
	weeklySubmissions: number;
	weeklySubmissionsDeltaPercent: number;
	openAssignmentCount: number;
	pendingJoinRequestsCount: number;
	weakTopicsCount: number;
}

export interface ClassroomItem {
	id: number;
	name: string;
	description?: string | null;
	joinCode: string;
	requireApproval: boolean;
	isArchived: boolean;
	memberCount?: number;
	teacherName?: string;
}

export interface ClassroomMemberItem {
	studentId: number;
	displayName: string;
	email?: string | null;
	status: string;
	joinedAt?: string;
}

export interface ClassroomGroupItem {
	id: number;
	name: string;
	memberCount?: number;
}

export interface HeatmapTopicCell {
	topicId: number;
	topicName: string;
	averageMastery: number;
	attemptedStudents: number;
}

export interface ClassroomHeatmapData {
	classroomId: number;
	classroomName?: string;
	topics: HeatmapTopicCell[];
}

export function useTeacherDashboardQuery(enabled: boolean) {
	return useQuery({
		queryKey: ['teacher-dashboard'],
		enabled,
		queryFn: async () => {
			const res = await httpClient.get<TeacherDashboardData>('/analytics/teacher/dashboard');
			return res.data;
		},
	});
}

export function useTeachingClassroomsQuery(enabled: boolean) {
	return useQuery({
		queryKey: ['classrooms-teaching'],
		enabled,
		queryFn: async () => {
			const res = await httpClient.get<PagingResult<ClassroomItem>>('/classrooms/teaching', {
				params: { pageNumber: 1, pageSize: 50 },
			});
			return res.data;
		},
	});
}

export function useEnrolledClassroomsQuery(enabled: boolean) {
	return useQuery({
		queryKey: ['classrooms-enrolled'],
		enabled,
		queryFn: async () => {
			const res = await httpClient.get<PagingResult<ClassroomItem>>('/classrooms/enrolled', {
				params: { pageNumber: 1, pageSize: 50 },
			});
			return res.data;
		},
	});
}

export function useClassroomDetailQuery(classroomId: string | undefined) {
	return useQuery({
		queryKey: ['classroom-detail', classroomId],
		enabled: Boolean(classroomId),
		queryFn: async () => {
			const res = await httpClient.get<ClassroomItem>(`/classrooms/${classroomId}`);
			return res.data;
		},
	});
}

export function useClassroomMembersQuery(classroomId: string | undefined) {
	return useQuery({
		queryKey: ['classroom-members', classroomId],
		enabled: Boolean(classroomId),
		queryFn: async () => {
			const res = await httpClient.get<ClassroomMemberItem[]>(`/classrooms/${classroomId}/members`);
			return res.data;
		},
	});
}

export function useClassroomGroupsQuery(classroomId: string | undefined, enabled: boolean) {
	return useQuery({
		queryKey: ['classroom-groups', classroomId],
		enabled: Boolean(classroomId) && enabled,
		queryFn: async () => {
			const res = await httpClient.get<ClassroomGroupItem[]>(`/classrooms/${classroomId}/groups`);
			return res.data;
		},
	});
}

export function useClassroomHeatmapQuery(classroomId: string | undefined) {
	return useQuery({
		queryKey: ['classroom-heatmap', classroomId],
		enabled: Boolean(classroomId),
		queryFn: async () => {
			const res = await httpClient.get<ClassroomHeatmapData>(`/classrooms/${classroomId}/heatmap`);
			return res.data;
		},
	});
}

export function useCreateClassroomMutation() {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: async (payload: { name: string; description?: string; requireApproval?: boolean }) => {
			const res = await httpClient.post<number>('/classrooms', payload);
			return res.data;
		},
		onSuccess: () => {
			void queryClient.invalidateQueries({ queryKey: ['classrooms-teaching'] });
			void queryClient.invalidateQueries({ queryKey: ['teacher-dashboard'] });
		},
	});
}

export function useJoinClassroomMutation() {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: async (joinCode: string) => {
			const res = await httpClient.post('/classrooms/join', { joinCode });
			return res.data;
		},
		onSuccess: () => {
			void queryClient.invalidateQueries({ queryKey: ['classrooms-enrolled'] });
		},
	});
}

export function useClassroomActionMutation(classroomId: string | undefined) {
	const queryClient = useQueryClient();
	const invalidate = () => {
		void queryClient.invalidateQueries({ queryKey: ['classroom-detail', classroomId] });
		void queryClient.invalidateQueries({ queryKey: ['classrooms-teaching'] });
		void queryClient.invalidateQueries({ queryKey: ['teacher-dashboard'] });
	};
	return {
		regenerateCode: useMutation({
			mutationFn: async () => (await httpClient.post<string>(`/classrooms/${classroomId}/regenerate-join-code`)).data,
			onSuccess: invalidate,
		}),
		archive: useMutation({
			mutationFn: async () => httpClient.post(`/classrooms/${classroomId}/archive`),
			onSuccess: invalidate,
		}),
		reactivate: useMutation({
			mutationFn: async () => httpClient.post(`/classrooms/${classroomId}/reactivate`),
			onSuccess: invalidate,
		}),
		remove: useMutation({
			mutationFn: async () => httpClient.delete(`/classrooms/${classroomId}`),
			onSuccess: invalidate,
		}),
		approveMember: useMutation({
			mutationFn: async (studentId: number) =>
				httpClient.post(`/classrooms/${classroomId}/members/${studentId}/approve`),
			onSuccess: () => {
				void queryClient.invalidateQueries({ queryKey: ['classroom-members', classroomId] });
				void queryClient.invalidateQueries({ queryKey: ['teacher-dashboard'] });
			},
		}),
		removeMember: useMutation({
			mutationFn: async (studentId: number) =>
				httpClient.delete(`/classrooms/${classroomId}/members/${studentId}`),
			onSuccess: () => {
				void queryClient.invalidateQueries({ queryKey: ['classroom-members', classroomId] });
				void queryClient.invalidateQueries({ queryKey: ['teacher-dashboard'] });
			},
		}),
	};
}
