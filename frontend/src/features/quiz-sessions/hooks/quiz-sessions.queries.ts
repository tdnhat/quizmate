import { useMutation, useQuery } from '@tanstack/react-query';
import { quizSessionsApi } from '../api/quiz-sessions.api';
import type { CreateGuestSessionTokenRequest } from '../models/request/quiz-session.request';
import { quizSessionsKeys } from './quiz-sessions.keys';

export function useSessionByJoinCode(code: string) {
	return useQuery({
		queryKey: quizSessionsKeys.byJoinCode(code),
		queryFn: () => quizSessionsApi.getByJoinCode(code),
		enabled: Boolean(code),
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

export function useSessionReport(id: number | undefined) {
	return useQuery({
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
		mutationFn: ({
			sessionId,
			request,
		}: {
			sessionId: number;
			request: CreateGuestSessionTokenRequest;
		}) => quizSessionsApi.createGuestToken(sessionId, request),
	});
}
