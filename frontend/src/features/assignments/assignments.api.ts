import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { httpClient } from '@/shared/api/http-client';
import type { PagingResult } from '@/features/discover/discover.types';
import type { TakeQuizPayload } from '@/features/learning/learning.types';

export interface AssignmentItem {
	id: number;
	classroomId: number;
	classroomName?: string;
	quizId: number;
	title: string;
	instructions?: string | null;
	mode: string;
	status: string;
	dueAt?: string | null;
	maxAttempts?: number | null;
}

export interface SubmissionSummaryItem {
	studentId: number;
	displayName: string;
	bestResultId?: number | null;
	bestScore?: number | null;
	maxScore?: number | null;
	lastSubmittedAt?: string | null;
	isSubmitted?: boolean;
}

export interface ManagedSubmissionItem {
	assignmentId: number;
	title: string;
	classroomName?: string;
	studentId: number;
	displayName: string;
	attemptCount: number;
	bestScore?: number | null;
	maxScore?: number | null;
	isPassed?: boolean;
	lastSubmittedAt?: string | null;
}

export function useCreateClassPractice(classroomId: string) {
	const cache = useQueryClient();
	return useMutation({
		mutationFn: async (payload: { quizId: number; title: string }) => {
			const { data } = await httpClient.post<number>(`/classrooms/${classroomId}/assignments`, payload);
			return data;
		},
		onSuccess: () => cache.invalidateQueries({ queryKey: ['assignments', classroomId] }),
	});
}

export function useAssignmentsQuery(classroomId?: string) {
	return useQuery({
		queryKey: ['assignments', classroomId ?? 'mine'],
		queryFn: async () => {
			const url = classroomId ? `/classrooms/${classroomId}/assignments` : '/assignments/mine';
			const res = await httpClient.get<PagingResult<AssignmentItem>>(url, {
				params: { pageNumber: 1, pageSize: 50 },
			});
			return res.data;
		},
	});
}

export function useAssignmentDetailQuery(assignmentId: string | undefined) {
	return useQuery({
		queryKey: ['assignment-detail', assignmentId],
		enabled: Boolean(assignmentId),
		queryFn: async () => {
			const res = await httpClient.get<AssignmentItem>(`/assignments/${assignmentId}`);
			return res.data;
		},
	});
}

export function useAssignmentTakeQuery(assignmentId: string | undefined) {
	return useQuery({
		queryKey: ['assignment-take', assignmentId],
		enabled: Boolean(assignmentId),
		queryFn: async () => {
			const res = await httpClient.get<TakeQuizPayload>(`/assignments/${assignmentId}/take`);
			return res.data;
		},
	});
}

export function useAssignmentSubmissionsQuery(assignmentId: string | undefined, enabled: boolean) {
	return useQuery({
		queryKey: ['assignment-submissions', assignmentId],
		enabled: Boolean(assignmentId) && enabled,
		queryFn: async () => {
			const res = await httpClient.get<SubmissionSummaryItem[]>(`/assignments/${assignmentId}/submissions`);
			return res.data;
		},
	});
}

export function useManagedSubmissionsQuery(statusFilter: string) {
	return useQuery({
		queryKey: ['managed-submissions', statusFilter],
		queryFn: async () => {
			const res = await httpClient.get<PagingResult<ManagedSubmissionItem>>('/assignments/submissions', {
				params: { pageNumber: 1, pageSize: 50 },
			});
			return res.data;
		},
	});
}

export function useAssignmentActionsMutation(assignmentId: string | undefined) {
	const queryClient = useQueryClient();
	const invalidate = () => {
		void queryClient.invalidateQueries({ queryKey: ['assignment-detail', assignmentId] });
		void queryClient.invalidateQueries({ queryKey: ['assignments'] });
	};
	return {
		close: useMutation({
			mutationFn: async () => httpClient.post(`/assignments/${assignmentId}/close`),
			onSuccess: invalidate,
		}),
		reopen: useMutation({
			mutationFn: async () => httpClient.post(`/assignments/${assignmentId}/reopen`),
			onSuccess: invalidate,
		}),
		remove: useMutation({
			mutationFn: async () => httpClient.delete(`/assignments/${assignmentId}`),
			onSuccess: invalidate,
		}),
	};
}

/** Wired directly to BE P0-1 `PUT /api/results/{id}/feedback`. */
export function useSaveTeacherFeedbackMutation(resultId: string | undefined) {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: async (feedback: string) => {
			const res = await httpClient.put<{
				resultId: number;
				teacherFeedback: string | null;
				feedbackUpdatedAt: string | null;
			}>(`/results/${resultId}/feedback`, { feedback });
			return res.data;
		},
		onSuccess: () => {
			void queryClient.invalidateQueries({ queryKey: ['result-detail', resultId] });
		},
	});
}
