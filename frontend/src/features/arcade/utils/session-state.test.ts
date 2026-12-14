import { describe, expect, it } from 'vitest';
import { describe as describeAnswer } from '../models/challenge.model';
import type { ArcadeItemResponse } from '../models/response/arcade.response';
import { sessionState, toChallenge } from './session-state';
import { latestTopic } from './topics';

function turn(position: number, correct?: boolean, isRetry = false): ArcadeItemResponse {
	return {
		position,
		isRetry,
		game: 'odd',
		prompt: 'Pick one',
		slots: 1,
		steps: [],
		choices: [
			{ id: 1, text: 'B' },
			{ id: 0, text: 'A' },
		],
		feedback:
			correct === undefined
				? null
				: { position, answer: [0], correct, solution: [0], explanation: '' },
	};
}

describe('sessionState', () => {
	it('resumes at the first unanswered turn', () => {
		const state = sessionState([turn(1), turn(0, true)]);
		expect(state.pending?.position).toBe(1);
		expect(state.answered).toBe(1);
		expect(state.action).toBe('next');
	});

	it('offers one retry round after mistakes in the main round', () => {
		expect(sessionState([turn(0, false), turn(1, true)]).action).toBe('retry');
		expect(sessionState([turn(0, true), turn(1, true)]).action).toBe('finish');
	});

	it('counts the retry round on its own and finishes after it', () => {
		const items = [turn(0, false), turn(1, true), turn(2, undefined, true)];
		const state = sessionState(items);
		expect(state.retryRound).toBe(true);
		expect(state.round.map((i) => i.position)).toEqual([2]);
		items[2] = turn(2, false, true);
		expect(sessionState(items).action).toBe('finish');
	});
});

describe('toChallenge', () => {
	it('indexes choices by their original ID and hides empty steps', () => {
		const challenge = toChallenge(turn(0));
		expect(challenge.choices).toEqual(['A', 'B']);
		expect(challenge.steps).toBeUndefined();
		expect(describeAnswer(challenge, [1])).toBe('B');
	});
});

describe('latestTopic', () => {
	const topic = (id: number, lastPlayedAt: string | null, activeSessionId: number | null) => ({
		id,
		name: `Topic ${id}`,
		subject: 'Maths',
		grade: 'Grade 6',
		challengeCount: 8,
		reviewCount: 0,
		lastPlayedAt,
		activeSessionId,
	});

	it('prefers an unfinished session, then the most recent practice', () => {
		const played = topic(1, '2026-12-14T10:00:00Z', null);
		const open = topic(2, '2026-12-13T10:00:00Z', 7);
		expect(latestTopic([played, open])?.id).toBe(2);
		expect(latestTopic([played, topic(3, '2026-12-12T10:00:00Z', null)])?.id).toBe(1);
		expect(latestTopic([topic(4, null, null)])).toBeUndefined();
	});
});
