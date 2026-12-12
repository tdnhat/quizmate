import { formatPassRate, formatPoints } from '@/lib/format';

export const LEADERBOARD_MESSAGES = {
	title: 'Leaderboard',
	subtitle: 'Top scores on this quiz',
	totalRanked: (count: number) =>
		`${count} ${count === 1 ? 'player' : 'players'} · best result each`,
	yourRank: (rank: number) => `Your rank: #${rank}`,
	scoreFormat: (score: number, maxScore: number) =>
		`${formatPoints(score)} / ${formatPoints(maxScore)}`,
	passRateFormat: formatPassRate,
	loadErrorTitle: 'Unable to load leaderboard',
	loadErrorMessage: 'Failed to load leaderboard entries. Please try again.',
	emptyTitle: 'No scores yet',
	notLive: 'Not live: reload for new scores',
	emptyDescription: 'Be the first to complete this quiz and appear on the leaderboard.',
} as const;
