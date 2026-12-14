import { useMutation, useQuery } from '@tanstack/react-query';
import { isApiError } from '@/shared/api/api-error';
import { quizSessionsApi } from '../api/quiz-sessions.api';
import type { CreateGuestSessionTokenRequest } from '../models/request/quiz-session.request';
import { quizSessionsKeys } from './quiz-sessions.keys';

export function useSessionByJoinCode(code: string) {
	return useQuery({
		queryKey: quizSessionsKeys.byJoinCode(code),
		queryFn: () => quizSessionsApi.getByJoinCode(code),
		enabled: Boolean(code),
		// The join page explains a wrong or finished code itself; a toast would repeat it.
		meta: { skipGlobalError: true },
		retry: false,
	});
}

export function useSessionDetails(id: number | undefined) {
	return useQuery({
		queryKey: quizSessionsKeys.detail(id ?? 0),
		queryFn: () => quizSessionsApi.getById(id!),
		enabled: Boolean(id && id > 0),
	});
}

export function useSessionResults(
	id: number | undefined,
	enabled: boolean,
	guestSessionId?: number,
) {
	return useQuery({
		queryKey: quizSessionsKeys.results(id ?? 0),
		queryFn: () => quizSessionsApi.getResults(id!, guestSessionId),
		enabled: enabled && Boolean(id && id > 0),
	});
}

const ANSWER_KEY_RETRIES = 4;
const ANSWER_KEY_RETRY_MS = 1500;

/**
 * The right answer to a live question, asked for once the local countdown reaches zero. The
 * server can still be a moment from closing the question then, so a 409 is retried briefly;
 * a 404 (an API without the endpoint) is not.
 */
export function useSessionAnswerKey(
	id: number | undefined,
	questionId: number | undefined,
	enabled: boolean,
	guestSessionId?: number,
) {
	return useQuery({
		queryKey: quizSessionsKeys.answerKey(id ?? 0, questionId ?? 0),
		queryFn: () => quizSessionsApi.getAnswerKey(id!, questionId!, guestSessionId),
		enabled: enabled && Boolean(id && questionId),
		staleTime: Infinity,
		retry: (failureCount, error) =>
			isApiError(error) && error.status === 409 && failureCount < ANSWER_KEY_RETRIES,
		retryDelay: ANSWER_KEY_RETRY_MS,
	});
}

export function useSessionReport(id: number | undefined) {
	return useQuery({
		meta: { skipGlobalError: true },
		queryKey: quizSessionsKeys.report(id ?? 0),
		queryFn: () => quizSessionsApi.getReport(id!),
		enabled: Boolean(id && id > 0),
	});
}

export function useCreateSessionMutation() {
	return useMutation({
		mutationFn: (quizId: number) => quizSessionsApi.create({ quizId }),
	});
}

export function useCreateGuestTokenMutation() {
	return useMutation({
		meta: { skipGlobalError: true },
		mutationFn: ({
			sessionId,
			request,
		}: {
			sessionId: number;
			request: CreateGuestSessionTokenRequest;
		}) => quizSessionsApi.createGuestToken(sessionId, request),
	});
}
