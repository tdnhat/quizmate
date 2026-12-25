import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { httpClient } from '@/shared/api/http-client';
import type { PagingResult, QuizSummaryItem } from '@/features/discover/discover.types';

export interface AdminDashboardData {
	publicQuizzesCount: number;
	publicQuizzesWeeklyDelta: number;
	attemptsLast30Days: number;
	passRateLast30Days: number;
	activeUsersByRole: Record<string, number>;
	curriculumTopicsCount: number;
	pendingApprovalCount: number;
	reportedQuizzesCount: number;
}

export interface AdminResultSummaryItem {
	id: number;
	quizId: number;
	quizTitle: string;
	studentDisplayName?: string;
	source: string;
	score: number;
	maxScore: number;
	isPassed: boolean;
	attemptedAt: string;
}

export interface CurriculumNode {
	id: number;
	name: string;
	slug?: string;
	isActive: boolean;
	isFeatured?: boolean;
}

export function useAdminDashboardQuery(enabled: boolean) {
	return useQuery({
		queryKey: ['admin-dashboard'],
		enabled,
		queryFn: async () => {
			const res = await httpClient.get<AdminDashboardData>('/analytics/admin/dashboard');
			return res.data;
		},
	});
}

export function useAdminQuizzesQuery(search = '') {
	return useQuery({
		queryKey: ['admin-quizzes', search],
		queryFn: async () => {
			const res = await httpClient.get<PagingResult<QuizSummaryItem>>('/quizzes/management', {
				params: { search: search || undefined, pageNumber: 1, pageSize: 50 },
			});
			return res.data;
		},
	});
}

export function useAdminQuizModerationMutation() {
	const queryClient = useQueryClient();
	const invalidate = () => {
		void queryClient.invalidateQueries({ queryKey: ['admin-quizzes'] });
		void queryClient.invalidateQueries({ queryKey: ['admin-dashboard'] });
	};
	return {
		archive: useMutation({
			mutationFn: async (quizId: number) => httpClient.post(`/quizzes/${quizId}/archive`),
			onSuccess: invalidate,
		}),
		reactivate: useMutation({
			mutationFn: async (quizId: number) => httpClient.post(`/quizzes/${quizId}/reactivate`),
			onSuccess: invalidate,
		}),
	};
}

export function useAdminResultsQuery(params: { search?: string; source?: string; isPassed?: string }) {
	return useQuery({
		queryKey: ['admin-results', params],
		queryFn: async () => {
			const res = await httpClient.get<PagingResult<AdminResultSummaryItem>>('/results', {
				params: {
					search: params.search || undefined,
					source: params.source || undefined,
					isPassed: params.isPassed === '' ? undefined : params.isPassed === 'true',
					pageNumber: 1,
					pageSize: 50,
				},
			});
			return res.data;
		},
	});
}

export function useCurriculumsQuery() {
	return useQuery({
		queryKey: ['admin-curriculums'],
		queryFn: async () => {
			const res = await httpClient.get<PagingResult<CurriculumNode>>('/curriculums', {
				params: { pageNumber: 1, pageSize: 50 },
			});
			return res.data;
		},
	});
}

export function useGradesByCurriculumQuery(curriculumId: number | null) {
	return useQuery({
		queryKey: ['admin-grades', curriculumId],
		enabled: Boolean(curriculumId),
		queryFn: async () => (await httpClient.get<CurriculumNode[]>(`/curriculums/${curriculumId}/grades`)).data,
	});
}

export function useSubjectsByGradeQuery(gradeId: number | null) {
	return useQuery({
		queryKey: ['admin-subjects', gradeId],
		enabled: Boolean(gradeId),
		queryFn: async () => (await httpClient.get<CurriculumNode[]>(`/grades/${gradeId}/subjects`)).data,
	});
}

export function useTopicsBySubjectAdminQuery(subjectId: number | null) {
	return useQuery({
		queryKey: ['admin-topics', subjectId],
		enabled: Boolean(subjectId),
		queryFn: async () => (await httpClient.get<CurriculumNode[]>(`/subjects/${subjectId}/topics`)).data,
	});
}

export function useDeleteCurriculumItemMutation() {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: async ({ entity, id }: { entity: 'curriculums' | 'grades' | 'subjects' | 'topics'; id: number }) => {
			await httpClient.delete(`/${entity}/${id}`);
		},
		onSuccess: () => {
			void queryClient.invalidateQueries({ queryKey: ['admin-curriculums'] });
			void queryClient.invalidateQueries({ queryKey: ['admin-grades'] });
			void queryClient.invalidateQueries({ queryKey: ['admin-subjects'] });
			void queryClient.invalidateQueries({ queryKey: ['admin-topics'] });
		},
	});
}
