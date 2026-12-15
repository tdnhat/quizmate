import { describe, expect, it } from 'vitest';
import {
	applyScoreUpdate,
	type LiveParticipant,
	removeParticipant,
	upsertParticipant,
} from './live-participants.utility';

function participant(participantId: number, score = 0): LiveParticipant {
	return {
		participantId,
		userId: -participantId,
		username: `Player ${participantId}`,
		score,
		isActive: true,
		isGuest: true,
		joinedAt: '2026-12-15T08:00:00Z',
	};
}

describe('live participants', () => {
	it('puts the latest join first and replaces a re-join without duplicating it', () => {
		const list = [participant(1), participant(2)];

		expect(upsertParticipant(list, participant(3)).map((item) => item.participantId)).toEqual([
			3, 1, 2,
		]);
		const rejoined = upsertParticipant(list, participant(2, 40));
		expect(rejoined.map((item) => item.participantId)).toEqual([2, 1]);
		expect(rejoined[0].score).toBe(40);
	});

	it('removes by participant id and updates only the scored participant', () => {
		const list = [participant(1), participant(2)];

		expect(removeParticipant(list, 1).map((item) => item.participantId)).toEqual([2]);
		const scored = applyScoreUpdate(list, {
			participantId: 2,
			userId: -2,
			score: 25,
			lastPoints: 25,
			timeTaken: 4,
		});
		expect(scored.map((item) => item.score)).toEqual([0, 25]);
		expect(scored[0]).toBe(list[0]);
	});
});
