import type {
	QuizLeaderboardEntryResponse,
	QuizLeaderboardResponse,
} from '../models/response/leaderboard.response';

/** Sent to subscribers when a quiz's top entries change; it carries no caller-specific fields. */
export interface QuizLeaderboardUpdatedMessage {
	quizId: number;
	entries: QuizLeaderboardEntryResponse[];
	totalRankedUsers: number;
}

/**
 * Applies a push to the cached leaderboard. The push is the same for every subscriber, so the
 * caller's own rank is kept unless the push ranks them, and its top list is cut to the size shown.
 */
export function applyLeaderboardUpdate(
	previous: QuizLeaderboardResponse | undefined,
	message: QuizLeaderboardUpdatedMessage,
	top: number,
	currentUserId: number | undefined,
): QuizLeaderboardResponse {
	const pushedEntry =
		currentUserId === undefined
			? undefined
			: message.entries.find((entry) => entry.userId === currentUserId);
	return {
		quizId: message.quizId,
		entries: message.entries.slice(0, top),
		totalRankedUsers: message.totalRankedUsers,
		currentUserRank: pushedEntry?.rank ?? previous?.currentUserRank ?? null,
		currentUserEntry: pushedEntry ?? previous?.currentUserEntry ?? null,
	};
}
