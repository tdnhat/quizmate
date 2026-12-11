import { describe, expect, it } from 'vitest';
import {
	groupPublishErrors,
	publishErrorFieldPath,
	validateForPublish,
} from './validate-for-publish.utility';

const question = (overrides = {}) => ({
	id: null,
	text: 'What is 2 + 2?',
	questionType: 'SingleChoice' as const,
	points: 10,
	timeLimitSeconds: null,
	imageUrl: null,
	explanation: '',
	answers: [
		{ id: null, text: '4', isCorrect: true, explanation: '' },
		{ id: null, text: '5', isCorrect: false, explanation: '' },
	],
	...overrides,
});

describe('validateForPublish', () => {
	it('accepts a complete draft', () => {
		expect(validateForPublish({ title: 'Maths', questions: [question()] })).toEqual([]);
	});

	it('reports quiz-level problems with a null question index', () => {
		expect(validateForPublish({ title: ' ', questions: [] })).toEqual([
			{ questionIndex: null, field: 'title', message: 'A quiz must have a title.' },
			{
				questionIndex: null,
				field: 'questions',
				message: 'A quiz must have at least one question before publishing.',
			},
		]);
	});

	it('mirrors the backend question rules', () => {
		const errors = validateForPublish({
			title: 'Maths',
			questions: [
				question(),
				question({
					text: '',
					points: 0,
					timeLimitSeconds: 601,
					answers: [{ id: null, text: '', isCorrect: false, explanation: '' }],
				}),
			],
		});
		expect(errors.map((e) => [e.questionIndex, e.field])).toEqual([
			[1, 'text'],
			[1, 'points'],
			[1, 'timeLimitSeconds'],
			[1, 'answers'],
			[1, 'answers'],
			[1, 'answers'],
		]);
	});
});

describe('publishErrorFieldPath', () => {
	it('points answer errors at the first blank answer', () => {
		const values = {
			title: 'Maths',
			questions: [
				question({
					answers: [
						{ id: null, text: 'a', isCorrect: true, explanation: '' },
						{ id: null, text: '', isCorrect: false, explanation: '' },
					],
				}),
			],
		};
		expect(
			publishErrorFieldPath({ questionIndex: 0, field: 'answers', message: '' }, values),
		).toBe('questions.0.answers.1.text');
		expect(
			publishErrorFieldPath({ questionIndex: null, field: 'title', message: '' }, values),
		).toBe('title');
	});
});

describe('groupPublishErrors', () => {
	it('puts quiz details first, then questions in order', () => {
		const groups = groupPublishErrors([
			{ questionIndex: 2, field: 'text', message: '' },
			{ questionIndex: null, field: 'title', message: '' },
			{ questionIndex: 0, field: 'points', message: '' },
		]);
		expect(groups.map((g) => g.questionIndex)).toEqual([null, 0, 2]);
	});
});
