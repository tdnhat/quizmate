import { QUIZ_SESSION_ENDPOINTS } from '@/config/api-endpoints';
import { httpClient } from '@/shared/api/http-client';
import type {
	CreateGuestSessionTokenRequest,
	CreateQuizSessionRequest,
	JoinQuizSessionRequest,
	SubmitQuizSessionAnswerRequest,
} from '../models/request/quiz-session.request';
import type {
	CreateGuestSessionTokenResponse,
	HostedQuizSessionResponse,
	JoinQuizSessionResponse,
	QuizSessionDetailsResponse,
	QuizSessionJoinInfoResponse,
	QuizSessionReportResponse,
	QuizSessionAnswerKeyResponse,
	QuizSessionResultResponse,
	SubmitQuizSessionAnswerResponse,
	SubscribeQuizSessionHostResponse,
} from '../models/response/quiz-session.response';

export const quizSessionsApi = {
	async create(request: CreateQuizSessionRequest): Promise<number> {
		const response = await httpClient.post<number>(QUIZ_SESSION_ENDPOINTS.create, request);
		return response.data;
	},

	async getById(id: number, guestSessionId?: number): Promise<QuizSessionDetailsResponse> {
		const response = await httpClient.get<QuizSessionDetailsResponse>(
			QUIZ_SESSION_ENDPOINTS.byId(id),
			guestSessionId ? { authMode: 'guest', guestSessionId } : undefined,
		);
		return response.data;
	},

	async getByJoinCode(code: string): Promise<QuizSessionJoinInfoResponse> {
		const response = await httpClient.get<QuizSessionJoinInfoResponse>(
			QUIZ_SESSION_ENDPOINTS.byJoinCode(code),
			{ authMode: 'none' },
		);
		return response.data;
	},

	async createGuestToken(
		id: number,
		request: CreateGuestSessionTokenRequest,
	): Promise<CreateGuestSessionTokenResponse> {
		const response = await httpClient.post<CreateGuestSessionTokenResponse>(
			QUIZ_SESSION_ENDPOINTS.guestTokens(id),
			request,
			{ authMode: 'none' },
		);
		return response.data;
	},

	async listMine(): Promise<HostedQuizSessionResponse[]> {
		const response = await httpClient.get<HostedQuizSessionResponse[]>(
			QUIZ_SESSION_ENDPOINTS.mine,
		);
		return response.data;
	},

	/** 409 while the question is still open; 404 on an API without the endpoint (before 2026-12-13). */
	async getAnswerKey(
		id: number,
		questionId: number,
		guestSessionId?: number,
	): Promise<QuizSessionAnswerKeyResponse> {
		const response = await httpClient.get<QuizSessionAnswerKeyResponse>(
			QUIZ_SESSION_ENDPOINTS.answerKey(id, questionId),
			guestSessionId ? { authMode: 'guest', guestSessionId } : undefined,
		);
		return response.data;
	},

	async getResults(id: number, guestSessionId?: number): Promise<QuizSessionResultResponse> {
		const response = await httpClient.get<QuizSessionResultResponse>(
			QUIZ_SESSION_ENDPOINTS.results(id),
			guestSessionId ? { authMode: 'guest', guestSessionId } : undefined,
		);
		return response.data;
	},

	async getReport(id: number): Promise<QuizSessionReportResponse> {
		const response = await httpClient.get<QuizSessionReportResponse>(
			QUIZ_SESSION_ENDPOINTS.report(id),
		);
		return response.data;
	},

	async join(
		id: number,
		request: JoinQuizSessionRequest = {},
		guestSessionId?: number,
	): Promise<JoinQuizSessionResponse> {
		const response = await httpClient.post<JoinQuizSessionResponse>(
			QUIZ_SESSION_ENDPOINTS.join(id),
			request,
			guestSessionId ? { authMode: 'guest', guestSessionId } : undefined,
		);
		return response.data;
	},

	/** Subscribes the host's realtime connection; returns the open question when the session is active. */
	async subscribeHost(id: number): Promise<SubscribeQuizSessionHostResponse> {
		const response = await httpClient.post<SubscribeQuizSessionHostResponse>(
			QUIZ_SESSION_ENDPOINTS.hostSubscription(id),
		);
		return response.data;
	},

	async start(id: number): Promise<void> {
		await httpClient.post(QUIZ_SESSION_ENDPOINTS.start(id));
	},

	async advanceQuestion(id: number): Promise<void> {
		await httpClient.post(QUIZ_SESSION_ENDPOINTS.advanceQuestion(id));
	},

	async end(id: number): Promise<void> {
		await httpClient.post(QUIZ_SESSION_ENDPOINTS.end(id));
	},

	async close(id: number): Promise<void> {
		await httpClient.post(QUIZ_SESSION_ENDPOINTS.close(id));
	},

	async submitAnswer(
		id: number,
		request: SubmitQuizSessionAnswerRequest,
		guestSessionId?: number,
	): Promise<SubmitQuizSessionAnswerResponse> {
		const response = await httpClient.post<SubmitQuizSessionAnswerResponse>(
			QUIZ_SESSION_ENDPOINTS.answers(id),
			request,
			guestSessionId ? { authMode: 'guest', guestSessionId } : undefined,
		);
		return response.data;
	},
};
