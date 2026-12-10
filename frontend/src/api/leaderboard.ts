import { api } from ".";

export interface QuizLeaderboardEntry {
    rank: number;
    userId: number;
    username: string;
    displayName: string;
    avatarUrl: string;
    score: number;
    maxScore: number;
    passRate: number;
    timeTaken: number;
    attemptedAt: string;
}

export interface QuizLeaderboardResponse {
    quizId: number;
    entries: QuizLeaderboardEntry[];
    currentUserRank: number | null;
    currentUserEntry: QuizLeaderboardEntry | null;
    totalRankedUsers: number;
}

export interface QuizLeaderboardUpdatedMessage {
    quizId: number;
    entries: QuizLeaderboardEntry[];
    totalRankedUsers: number;
}

export const getQuizLeaderboard = async (quizId: number, top = 10): Promise<QuizLeaderboardResponse> => {
    const response = await api.get<QuizLeaderboardResponse>(`/quizzes/${quizId}/leaderboard`, {
        params: { top },
    });
    return response.data;
};

export const subscribeQuizLeaderboard = async (
    quizId: number,
    headers: Record<string, string>
): Promise<void> => {
    await api.post(`/quizzes/${quizId}/leaderboard/subscription`, {}, { headers });
};

export const unsubscribeQuizLeaderboard = async (
    quizId: number,
    headers: Record<string, string>
): Promise<void> => {
    await api.delete(`/quizzes/${quizId}/leaderboard/subscription`, { headers });
};
