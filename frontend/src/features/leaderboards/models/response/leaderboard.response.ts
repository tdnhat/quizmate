export interface QuizLeaderboardEntryResponse {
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
	entries: QuizLeaderboardEntryResponse[];
	currentUserRank: number | null;
	currentUserEntry: QuizLeaderboardEntryResponse | null;
	totalRankedUsers: number;
}
