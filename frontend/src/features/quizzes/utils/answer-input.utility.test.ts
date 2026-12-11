import { describe, expect, it } from 'vitest';
import {
	moveOrderingItem,
	parseSubmittedPayload,
	pickChoice,
	seededShuffle,
	toAnswerFields,
} from './answer-input.utility';

const answers = [
	{ id: 1, text: 'a' },
	{ id: 2, text: 'b' },
	{ id: 3, text: 'c' },
];

describe('toAnswerFields', () => {
	it('sends one answerId for single choice', () => {
		expect(
			toAnswerFields({ questionType: 'SingleChoice', answers }, { kind: 'choice', answerIds: [2] }),
		).toEqual({ answerId: 2 });
	});

	it('sends selectedAnswerIds for multiple choice', () => {
		expect(
			toAnswerFields(
				{ questionType: 'MultipleChoice', answers },
				{ kind: 'choice', answerIds: [1, 3] },
			),
		).toEqual({ selectedAnswerIds: [1, 3] });
	});

	it('treats blank fill-in-the-blank text as unanswered', () => {
		expect(
			toAnswerFields({ questionType: 'FillInTheBlank', answers: [] }, { kind: 'text', text: '  ' }),
		).toBeNull();
	});

	it('sends only the matched pairs', () => {
		expect(
			toAnswerFields(
				{ questionType: 'Matching', answers },
				{ kind: 'matching', matches: { 1: 'x', 2: '' } },
			),
		).toEqual({ matchingPairs: [{ answerId: 1, matchedText: 'x' }] });
	});

	it('needs every ordering item', () => {
		const question = { questionType: 'Ordering', answers };
		expect(toAnswerFields(question, { kind: 'ordering', answerIds: [3, 1] })).toBeNull();
		expect(toAnswerFields(question, { kind: 'ordering', answerIds: [3, 1, 2] })).toEqual({
			orderedAnswerIds: [3, 1, 2],
		});
	});
});

describe('pickChoice', () => {
	it('toggles answers for multiple choice and replaces them otherwise', () => {
		const first = pickChoice('MultipleChoice', undefined, 1);
		expect(pickChoice('MultipleChoice', first, 2)).toEqual({ kind: 'choice', answerIds: [1, 2] });
		expect(pickChoice('SingleChoice', first, 2)).toEqual({ kind: 'choice', answerIds: [2] });
	});
});

describe('moveOrderingItem', () => {
	it('swaps with the neighbour and ignores moves past the ends', () => {
		expect(moveOrderingItem([1, 2, 3], 1, -1)).toEqual([2, 1, 3]);
		expect(moveOrderingItem([1, 2, 3], 2, 1)).toEqual([1, 2, 3]);
	});
});

describe('seededShuffle', () => {
	it('is stable for a seed and keeps every item', () => {
		const items = [1, 2, 3, 4, 5];
		expect(seededShuffle(items, 42)).toEqual(seededShuffle(items, 42));
		expect([...seededShuffle(items, 42)].sort()).toEqual(items);
	});
});

describe('parseSubmittedPayload', () => {
	it('reads each payload shape', () => {
		expect(parseSubmittedPayload('{"selectedAnswerId":4}').selectedAnswerIds).toEqual([4]);
		expect(parseSubmittedPayload('{"text":"Paris"}').text).toBe('Paris');
		expect(parseSubmittedPayload('{"pairs":[{"answerId":1,"matchedText":"x"}]}').pairs).toEqual([
			{ answerId: 1, matchedText: 'x' },
		]);
		expect(parseSubmittedPayload('{"orderedAnswerIds":[2,1]}').orderedAnswerIds).toEqual([2, 1]);
	});

	it('returns an empty answer for unreadable JSON', () => {
		expect(parseSubmittedPayload('{nope').selectedAnswerIds).toEqual([]);
	});
});
