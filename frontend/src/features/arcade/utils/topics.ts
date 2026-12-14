import type { ArcadeTopicResponse } from '../models/response/arcade.response';

/** The topic to resume: an unfinished session first, then the most recent practice. */
export function latestTopic(topics: ArcadeTopicResponse[]) {
	const played = topics.filter((t) => t.activeSessionId || t.lastPlayedAt);
	return played.sort(
		(a, b) =>
			Number(!!b.activeSessionId) - Number(!!a.activeSessionId) ||
			(b.lastPlayedAt ?? '').localeCompare(a.lastPlayedAt ?? ''),
	)[0];
}
