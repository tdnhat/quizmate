export const leaderboardsKeys = {
	all: ['leaderboards'] as const,
	quiz: (quizId: number, top?: number) => [...leaderboardsKeys.all, quizId, { top }] as const,
};
