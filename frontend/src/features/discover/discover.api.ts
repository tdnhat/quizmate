import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { httpClient } from '@/shared/api/http-client';
import type {
	LearningProgressData,
	PagingResult,
	QuizDetailItem,
	QuizLeaderboardData,
	QuizReviewItem,
	QuizReviewSummary,
	QuizSummaryItem,
	SubjectItem,
	TopicItem,
	UpcomingAssignmentItem,
} from './discover.types';

export interface QuizListParams {
	search?: string;
	subjectId?: number;
	topicId?: number;
	difficulty?: string;
	sortBy?: string;
	pageNumber?: number;
	pageSize?: number;
}

export function useSubjectsQuery(search = '') {
	return useQuery({
		queryKey: ['subjects', search],
		queryFn: async () => {
			const res = await httpClient.get<PagingResult<SubjectItem>>('/subjects', {
				params: { pageNumber: 1, pageSize: 50, search: search || undefined },
				authMode: 'none',
			});
			return res.data;
		},
	});
}

export function useSubjectBySlugQuery(slug: string | undefined) {
	return useQuery({
		queryKey: ['subject-by-slug', slug],
		enabled: Boolean(slug),
		queryFn: async () => {
			const res = await httpClient.get<SubjectItem>(`/subjects/by-slug/${slug}`, {
				authMode: 'none',
			});
			return res.data;
		},
	});
}

export function useSubjectTopicsQuery(subjectId: number | undefined) {
	return useQuery({
		queryKey: ['subject-topics', subjectId],
		enabled: Boolean(subjectId),
		queryFn: async () => {
			const res = await httpClient.get<TopicItem[]>(`/subjects/${subjectId}/topics`, {
				authMode: 'none',
			});
			return res.data;
		},
	});
}

export function useQuizzesQuery(params: QuizListParams) {
	return useQuery({
		queryKey: ['quizzes', params],
		queryFn: async () => {
			const res = await httpClient.get<{ items: QuizSummaryItem[]; totalCount: number }>('/quizzes', {
				params: {
					search: params.search || undefined,
					subjectId: params.subjectId || undefined,
					topicId: params.topicId || undefined,
					difficulty: params.difficulty || undefined,
					sortBy: params.sortBy || undefined,
					page: params.pageNumber ?? 1,
					pageSize: params.pageSize ?? 20,
				},
			});
			return res.data;
		},
	});
}

export function useQuizzesBySubjectSlugQuery(slug: string | undefined, topicId?: number) {
	return useQuery({
		queryKey: ['quizzes-by-subject', slug, topicId],
		enabled: Boolean(slug),
		queryFn: async () => {
			const res = await httpClient.get<PagingResult<QuizSummaryItem>>(
				`/quizzes/by-subject-slug/${slug}`,
				{ params: { pageNumber: 1, pageSize: 24, topicId: topicId || undefined } },
			);
			return res.data;
		},
	});
}

export function useQuizDetailQuery(quizId: string | undefined) {
	return useQuery({
		queryKey: ['quiz-detail', quizId],
		enabled: Boolean(quizId),
		retry: false,
		queryFn: async () => {
			const res = await httpClient.get<QuizDetailItem>(`/quizzes/${quizId}`);
			return res.data;
		},
	});
}

export function useQuizLeaderboardQuery(quizId: string | undefined, enabled: boolean) {
	return useQuery({
		queryKey: ['quiz-leaderboard', quizId],
		enabled: Boolean(quizId) && enabled,
		queryFn: async () => {
			const res = await httpClient.get<QuizLeaderboardData>(`/quizzes/${quizId}/leaderboard`, {
				params: { top: 20 },
			});
			return res.data;
		},
	});
}

export function useQuizReviewsQuery(quizId: string | undefined, enabled: boolean) {
	return useQuery({
		queryKey: ['quiz-reviews', quizId],
		enabled: Boolean(quizId) && enabled,
		queryFn: async () => {
			const res = await httpClient.get<PagingResult<QuizReviewItem>>(`/quizzes/${quizId}/reviews`, {
				params: { pageNumber: 1, pageSize: 20 },
				authMode: 'none',
			});
			return res.data;
		},
	});
}

export function useQuizReviewSummaryQuery(quizId: string | undefined) {
	return useQuery({
		queryKey: ['quiz-review-summary', quizId],
		enabled: Boolean(quizId),
		queryFn: async () => {
			const res = await httpClient.get<QuizReviewSummary>(`/quizzes/${quizId}/reviews/summary`, {
				authMode: 'none',
			});
			return res.data;
		},
	});
}

export function useQuizReviewDetailQuery(quizId: string | undefined, reviewId: string | undefined) {
	return useQuery({
		queryKey: ['quiz-review-detail', quizId, reviewId],
		enabled: Boolean(quizId && reviewId),
		retry: false,
		queryFn: async () => {
			const res = await httpClient.get<QuizReviewItem>(`/quizzes/${quizId}/reviews/${reviewId}`, {
				authMode: 'none',
			});
			return res.data;
		},
	});
}

export function useSavedQuizStatusQuery(quizId: string | undefined, enabled: boolean) {
	return useQuery({
		queryKey: ['saved-quiz-status', quizId],
		enabled: Boolean(quizId) && enabled,
		queryFn: async () => {
			const res = await httpClient.get<{ isSaved: boolean }>(`/saved-quizzes/${quizId}/status`);
			return res.data;
		},
	});
}

export function useToggleSavedQuizMutation(quizId: string | undefined) {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: async () => {
			const res = await httpClient.post<{ isSaved: boolean }>(`/saved-quizzes/${quizId}/toggle`);
			return res.data;
		},
		onSuccess: (data) => {
			queryClient.setQueryData(['saved-quiz-status', quizId], data);
			void queryClient.invalidateQueries({ queryKey: ['saved-quizzes'] });
		},
	});
}

export function useLearningProgressQuery(enabled: boolean) {
	return useQuery({
		queryKey: ['learning-progress-mine'],
		enabled,
		queryFn: async () => {
			const res = await httpClient.get<LearningProgressData>('/analytics/progress/mine');
			return res.data;
		},
	});
}

export function useMyUpcomingAssignmentsQuery(enabled: boolean) {
	return useQuery({
		queryKey: ['assignments-mine-preview'],
		enabled,
		queryFn: async () => {
			const res = await httpClient.get<PagingResult<UpcomingAssignmentItem>>('/assignments/mine', {
				params: { pageNumber: 1, pageSize: 4 },
			});
			return res.data;
		},
	});
}
