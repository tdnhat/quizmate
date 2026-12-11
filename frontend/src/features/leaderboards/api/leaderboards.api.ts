import { LEADERBOARD_ENDPOINTS } from '@/config/api-endpoints';
import { buildQueryString } from '@/lib/query-string';
import { httpClient } from '@/shared/api/http-client';
import type { QuizLeaderboardResponse } from '../models/response/leaderboard.response';

export const leaderboardsApi = {
	async getQuizLeaderboard(quizId: number, top?: number): Promise<QuizLeaderboardResponse> {
		const qs = buildQueryString({ top });
		const response = await httpClient.get<QuizLeaderboardResponse>(
			`${LEADERBOARD_ENDPOINTS.byQuiz(quizId)}${qs}`,
		);
		return response.data;
	},

	async subscribe(quizId: number): Promise<void> {
		await httpClient.post(LEADERBOARD_ENDPOINTS.subscription(quizId));
	},

	async unsubscribe(quizId: number): Promise<void> {
		await httpClient.delete(LEADERBOARD_ENDPOINTS.subscription(quizId));
	},
};
