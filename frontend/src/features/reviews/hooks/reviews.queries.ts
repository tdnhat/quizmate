import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useSession } from '@/shared/auth/use-session';
import { notify } from '@/shared/notify';
import { reviewsApi } from '../api/reviews.api';
import { REVIEWS_MESSAGES } from '../configurations/messages.const';
import type {
	SubmitQuizReviewRequest,
	UpdateQuizReviewRequest,
} from '../models/request/review.request';
import { reviewsKeys } from './reviews.keys';

export function useQuizReviews(quizId: number, page = 1) {
	return useQuery({
		queryKey: reviewsKeys.list(quizId, page),
		queryFn: () => reviewsApi.list(quizId, { page, pageSize: 10 }),
		enabled: quizId > 0,
		placeholderData: keepPreviousData,
	});
}

export function useQuizReviewSummary(quizId: number) {
	return useQuery({
		queryKey: reviewsKeys.summary(quizId),
		queryFn: () => reviewsApi.getSummary(quizId),
		enabled: quizId > 0,
	});
}

export function useCreateReview(quizId: number) {
	const queryClient = useQueryClient();

	return useMutation({
		meta: { skipGlobalError: true },
		mutationFn: (request: SubmitQuizReviewRequest) => reviewsApi.create(quizId, request),
		onSuccess: () => {
			notify.success(REVIEWS_MESSAGES.toasts.created);
			void queryClient.invalidateQueries({ queryKey: reviewsKeys.byQuiz(quizId) });
		},
	});
}

export function useUpdateReview(quizId: number) {
	const queryClient = useQueryClient();

	return useMutation({
		meta: { skipGlobalError: true },
		mutationFn: ({
			reviewId,
			request,
		}: {
			reviewId: number;
			request: UpdateQuizReviewRequest;
		}) => reviewsApi.update(quizId, reviewId, request),
		onSuccess: () => {
			notify.success(REVIEWS_MESSAGES.toasts.updated);
			void queryClient.invalidateQueries({ queryKey: reviewsKeys.byQuiz(quizId) });
		},
	});
}

export function useDeleteReview(quizId: number) {
	const queryClient = useQueryClient();

	return useMutation({
		meta: { skipGlobalError: true },
		mutationFn: (reviewId: number) => reviewsApi.remove(quizId, reviewId),
		onSuccess: () => {
			notify.success(REVIEWS_MESSAGES.toasts.deleted);
			void queryClient.invalidateQueries({ queryKey: reviewsKeys.byQuiz(quizId) });
		},
	});
}

export function useReviewDetail(quizId: number, reviewId: number) {
	const { user } = useSession();
	return useQuery({
		meta: { skipGlobalError: true },
		queryKey: reviewsKeys.detail(quizId, reviewId, user?.id ?? 0),
		queryFn: ({ signal }) => reviewsApi.byId(quizId, reviewId, signal),
		enabled: !!quizId && !!reviewId,
		retry: false,
		staleTime: 0,
		gcTime: 0,
	});
}
