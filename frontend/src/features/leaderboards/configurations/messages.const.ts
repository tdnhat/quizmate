import { formatPoints } from '@/lib/format';

export const LEADERBOARD_MESSAGES = {
	title: 'Leaderboard',
	subtitle: 'Top scores on this quiz',
	totalRanked: (count: number) => `${count} ranked`,
	yourRank: (rank: number) => `Your rank: #${rank}`,
	scoreFormat: (score: number, maxScore: number) =>
		`${formatPoints(score)} / ${formatPoints(maxScore)}`,
	passRateFormat: (rate: number) => `${Math.round(rate)}%`,
	loadErrorTitle: 'Unable to load leaderboard',
	loadErrorMessage: 'Failed to load leaderboard entries. Please try again.',
	emptyTitle: 'No scores yet',
	notLive: 'Not live: reload for new scores',
	emptyDescription: 'Be the first to complete this quiz and appear on the leaderboard.',
} as const;
