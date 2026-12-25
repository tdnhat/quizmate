import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { httpClient } from '@/shared/api/http-client';
import type { PagingResult, QuizSummaryItem } from '@/features/discover/discover.types';

export interface LiveSessionDetails {
	id: number;
	quizId: number;
	quizTitle?: string;
	joinCode: string;
	status: string;
	currentQuestionIndex?: number;
	participantCount?: number;
	participants?: Array<{ id: number; displayName: string; score?: number }>;
	currentQuestion?: {
		id: number;
		text: string;
		answers: Array<{ id: number; text: string }>;
	} | null;
}

export interface LiveSessionJoinInfo {
	sessionId: number;
	quizTitle: string;
	status: string;
	joinCode: string;
}

export interface LiveSessionReportData {
	sessionId: number;
	quizTitle: string;
	participantCount: number;
	accuracyPercent?: number;
	hardestQuestionText?: string | null;
	leaderboard: Array<{ displayName: string; score: number; rank: number }>;
}

export function useMyQuizzesForHostQuery() {
	return useQuery({
		queryKey: ['quizzes-mine-host'],
		queryFn: async () => {
			const res = await httpClient.get<PagingResult<QuizSummaryItem>>('/quizzes/mine', {
				params: { pageNumber: 1, pageSize: 50 },
			});
			return res.data;
		},
	});
}

export function useCreateLiveSessionMutation() {
	return useMutation({
		mutationFn: async (payload: { quizId: number; classroomId?: number | null }) => {
			const res = await httpClient.post<number>('/quiz-sessions', payload);
			return res.data;
		},
	});
}

export function useLiveSessionQuery(sessionId: string | undefined, isGuest = false) {
	return useQuery({
		queryKey: ['live-session', sessionId],
		enabled: Boolean(sessionId),
		refetchInterval: 5000,
		queryFn: async () => {
			const res = await httpClient.get<LiveSessionDetails>(`/quiz-sessions/${sessionId}`, {
				authMode: isGuest ? 'guest' : 'user',
				guestSessionId: sessionId ? Number(sessionId) : undefined,
			});
			return res.data;
		},
	});
}

export function useSessionByJoinCodeQuery(joinCode: string | undefined) {
	return useQuery({
		queryKey: ['live-session-by-code', joinCode],
		enabled: Boolean(joinCode),
		retry: false,
		queryFn: async () => {
			const res = await httpClient.get<LiveSessionJoinInfo>(
				`/quiz-sessions/by-join-code/${joinCode}`,
				{ authMode: 'none' },
			);
			return res.data;
		},
	});
}

export function useLiveSessionReportQuery(sessionId: string | undefined) {
	return useQuery({
		queryKey: ['live-session-report', sessionId],
		enabled: Boolean(sessionId),
		queryFn: async () => {
			const res = await httpClient.get<LiveSessionReportData>(`/quiz-sessions/${sessionId}/report`);
			return res.data;
		},
	});
}

export function useHostControlMutations(sessionId: string | undefined) {
	const queryClient = useQueryClient();
	const refresh = () => void queryClient.invalidateQueries({ queryKey: ['live-session', sessionId] });
	return {
		start: useMutation({
			mutationFn: async () => httpClient.post(`/quiz-sessions/${sessionId}/start`),
			onSuccess: refresh,
		}),
		advance: useMutation({
			mutationFn: async () => httpClient.post(`/quiz-sessions/${sessionId}/advance-question`),
			onSuccess: refresh,
		}),
		end: useMutation({
			mutationFn: async () => httpClient.post(`/quiz-sessions/${sessionId}/end`),
			onSuccess: refresh,
		}),
	};
}
