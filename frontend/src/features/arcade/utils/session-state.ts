import type { Challenge } from '../models/challenge.model';
import type { ArcadeItemResponse } from '../models/response/arcade.response';

export type SessionAction = 'next' | 'retry' | 'finish';

/** Where a session stands, derived from the saved turns alone so a reload resumes it. */
export function sessionState(items: ArcadeItemResponse[]) {
	const ordered = [...items].sort((a, b) => a.position - b.position);
	const pending = ordered.find((item) => !item.feedback);
	const retried = ordered.some((item) => item.isRetry);
	const retryRound = pending ? pending.isRetry : retried;
	const round = ordered.filter((item) => item.isRetry === retryRound);
	const missed = ordered.filter((item) => !item.isRetry && item.feedback?.correct === false);
	const action: SessionAction = pending
		? 'next'
		: !retried && missed.length > 0
			? 'retry'
			: 'finish';
	return {
		ordered,
		pending,
		retryRound,
		round,
		answered: round.filter((item) => item.feedback).length,
		action,
	};
}

/** Adapts a server turn to the board model: choice text is indexed by its original ID. */
export function toChallenge(item: ArcadeItemResponse): Challenge {
	const choices: string[] = [];
	for (const choice of item.choices) choices[choice.id] = choice.text;
	return {
		id: String(item.position),
		game: item.game,
		prompt: item.prompt,
		choices,
		slots: item.slots,
		steps: item.steps.length ? item.steps : undefined,
	};
}
