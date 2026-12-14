import { describe, expect, it } from 'vitest';
import type { AnswerableQuestion } from '../models/view/answer-input.model';
import { arcadeOptions, completeAnswer, linkPair } from './arcade.utility';
import { toAnswerFields } from './answer-input.utility';

function question(id: number, questionType: string, count = 2): AnswerableQuestion {
	return {
		id,
		questionType,
		answers: Array.from({ length: count }, (_, index) => ({
			id: 20 - index,
			text: String(index),
		})),
		matchOptions: questionType === 'Matching' ? [' Hà Nội ', 'Tokyo'] : [],
	};
}

describe('Arcade coverage', () => {
	it('keeps every question in source order for each preview and run', () => {
		const questions = [
			'Ordering',
			'MultipleChoice',
			'SingleChoice',
			'Matching',
			'FillInTheBlank',
			'TrueFalse',
		].map((type, index) => question(index + 1, type));
		const options = arcadeOptions(questions);
		expect(options.map(({ mode, coverage }) => [mode, coverage])).toEqual([
			['classic', 0],
			['mixed', 4],
			['connect', 1],
			['timeline', 1],
			['runner', 2],
		]);
		expect(options[1].rounds).toEqual([
			'timeline',
			'classic',
			'runner',
			'connect',
			'classic',
			'runner',
		]);
		expect(options[4].rounds).toEqual([
			'classic',
			'classic',
			'runner',
			'classic',
			'classic',
			'runner',
		]);
	});

	it('skips the selector for incompatible boards and omits mixed for one game', () => {
		const duplicate = question(1, 'Matching');
		duplicate.matchOptions = ['City', ' city '];
		const blank = question(2, 'Ordering');
		blank.answers[0].text = ' ';
		const missing = question(3, 'TrueFalse');
		missing.answers[0].id = 0;
		const invalid = [
			duplicate,
			blank,
			missing,
			question(4, 'Ordering', 9),
			question(5, 'SingleChoice', 4),
			question(6, 'Matching', 7),
		];
		expect(arcadeOptions(invalid)).toEqual([]);
		expect(
			arcadeOptions([...invalid, question(7, 'Ordering', 8)]).map(({ mode }) => mode),
		).toEqual(['classic', 'timeline']);
	});

	it('replaces occupied targets, unlinks and serializes original strings', () => {
		const pairs = question(1, 'Matching');
		const matches = linkPair({ 20: 'Tokyo' }, 19, 'Tokyo');
		expect(matches).toEqual({ 19: 'Tokyo' });
		expect(linkPair(matches, 19, 'Tokyo')).toEqual({});
		expect(completeAnswer(pairs, { kind: 'matching', matches })).toBe(false);
		expect(
			completeAnswer(pairs, { kind: 'matching', matches: { 19: 'Tokyo', 20: 'Tokyo' } }),
		).toBe(false);
		const value = { kind: 'matching' as const, matches: linkPair(matches, 20, ' Hà Nội ') };
		expect(completeAnswer(pairs, value)).toBe(true);
		expect(toAnswerFields(pairs, value)).toEqual({
			matchingPairs: [
				{ answerId: 20, matchedText: ' Hà Nội ' },
				{ answerId: 19, matchedText: 'Tokyo' },
			],
		});
	});

	it('rejects repeated or foreign IDs', () => {
		expect(
			completeAnswer(question(1, 'Ordering'), { kind: 'ordering', answerIds: [19, 19] }),
		).toBe(false);
		expect(
			completeAnswer(question(2, 'SingleChoice'), { kind: 'choice', answerIds: [1] }),
		).toBe(false);
	});
});
