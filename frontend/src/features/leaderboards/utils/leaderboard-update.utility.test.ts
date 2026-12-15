import { describe, expect, it } from 'vitest';
import type {
	QuizLeaderboardEntryResponse,
	QuizLeaderboardResponse,
} from '../models/response/leaderboard.response';
import { applyLeaderboardUpdate } from './leaderboard-update.utility';

function entry(userId: number, rank: number): QuizLeaderboardEntryResponse {
	return {
		rank,
		userId,
		username: `user${userId}`,
		displayName: `User ${userId}`,
		avatarUrl: '',
		score: 10 - rank,
		maxScore: 10,
		passRate: 1,
		timeTaken: 30,
		attemptedAt: '2026-12-15T08:00:00Z',
	};
}

const previous: QuizLeaderboardResponse = {
	quizId: 4,
	entries: [entry(1, 1)],
	currentUserRank: 40,
	currentUserEntry: entry(9, 40),
	totalRankedUsers: 50,
};

describe('applyLeaderboardUpdate', () => {
	it('keeps the caller rank the push does not carry and cuts the list to the size shown', () => {
		const next = applyLeaderboardUpdate(
			previous,
			{ quizId: 4, entries: [entry(2, 1), entry(1, 2), entry(3, 3)], totalRankedUsers: 51 },
			2,
			9,
		);

		expect(next.entries.map((item) => item.userId)).toEqual([2, 1]);
		expect(next.totalRankedUsers).toBe(51);
		expect(next.currentUserRank).toBe(40);
		expect(next.currentUserEntry?.userId).toBe(9);
	});

	it('takes the caller rank from the push when it ranks them', () => {
		const next = applyLeaderboardUpdate(
			previous,
			{ quizId: 4, entries: [entry(9, 1), entry(1, 2)], totalRankedUsers: 50 },
			10,
			9,
		);

		expect(next.currentUserRank).toBe(1);
		expect(next.currentUserEntry?.rank).toBe(1);
	});
});
