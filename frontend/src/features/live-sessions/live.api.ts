import { useRef } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { getAccessToken } from '@/shared/auth/token-storage';
import { getGuestSession } from '@/shared/auth/guest-token-storage';
import { realtimeClient } from '@/shared/realtime/realtime-client';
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
	participants?: Array<{ participantId: number; username: string; score?: number }>;
	answered?: boolean;
	currentQuestion?: {
		questionId: number;
		text: string;
		answers: Array<{ id: number; text: string }>;
	} | null;
}

export interface LiveSessionJoinInfo {
	id: number;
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

export function useLiveSessionQuery(sessionId: string | undefined, isGuest = false, participant = false) {
	const snapshot = useRef<{ key: string; question: LiveSessionDetails['currentQuestion']; answered: boolean } | null>(null);
	return useQuery({
		queryKey: ['live-session', sessionId, participant, isGuest],
		enabled: Boolean(sessionId),
		refetchInterval: 5000,
		queryFn: async () => {
			const res = await httpClient.get<LiveSessionDetails>(`/quiz-sessions/${sessionId}`, {
				authMode: isGuest ? 'guest' : 'user',
				guestSessionId: sessionId ? Number(sessionId) : undefined,
			});
			const session = res.data;
			if (session.status === 'Completed') return session;
			await realtimeClient.connect(isGuest
				? () => getGuestSession(session.id)?.token ?? null
				: getAccessToken);
			const key = [session.id, participant, realtimeClient.connectionId, session.status, session.currentQuestionIndex].join(':');
			if (snapshot.current?.key !== key) {
				const action = participant ? 'join' : 'host-subscription';
				const { data } = await httpClient.post<{
					currentQuestion: LiveSessionDetails['currentQuestion'];
					currentQuestionSubmission?: unknown;
				}>(`/quiz-sessions/${session.id}/${action}`, participant ? { joinCode: session.joinCode } : {}, {
					authMode: isGuest ? 'guest' : 'user', guestSessionId: session.id,
				});
				snapshot.current = { key, question: data.currentQuestion, answered: Boolean(data.currentQuestionSubmission) };
			}
			return { ...session, currentQuestion: snapshot.current.question, answered: snapshot.current.answered };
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
			const [report, results] = await Promise.all([
				httpClient.get<{ sessionId: number; quizTitle: string; totalParticipants: number;
					questions: { correctCount: number; incorrectCount: number; unansweredCount: number }[];
				}>(`/quiz-sessions/${sessionId}/report`),
				httpClient.get<{ participants: { username: string; score: number; rank: number }[] }>(
					`/quiz-sessions/${sessionId}/results`),
			]);
			const { questions, totalParticipants, quizTitle } = report.data;
			const total = questions.reduce((n, q) => n + q.correctCount + q.incorrectCount + q.unansweredCount, 0);
			return {
				sessionId: report.data.sessionId, quizTitle, participantCount: totalParticipants,
				accuracyPercent: total ? 100 * questions.reduce((n, q) => n + q.correctCount, 0) / total : 0,
				leaderboard: results.data.participants.map(({ username, score, rank }) => ({ displayName: username, score, rank })),
			} as LiveSessionReportData;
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
