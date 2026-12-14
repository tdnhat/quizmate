import { describe, expect, it } from 'vitest';
import type { StudioQuestionValues } from '../configurations/quiz-studio.schema';
import { createEmptyAnswer, createEmptyQuestion } from '../mappers/quiz-studio-form.mapper';
import {
	groupPublishErrors,
	mergePublishErrors,
	publishErrorFieldPath,
	validateForPublish,
} from './validate-for-publish.utility';

const answer = createEmptyAnswer;

const question = (overrides: Partial<StudioQuestionValues> = {}): StudioQuestionValues => ({
	...createEmptyQuestion(),
	text: 'What is 2 + 2?',
	answers: [answer({ text: '4', isCorrect: true }), answer({ text: '5' })],
	...overrides,
});

const messagesFor = (q: StudioQuestionValues) =>
	validateForPublish({ title: 'Maths', questions: [q] }).map((e) => e.message);

describe('validateForPublish', () => {
	it('reports repeated answers regardless of case and surrounding spaces', () => {
		const answers = [answer({ text: 'Hà Nội', isCorrect: true }), answer({ text: ' HÀ NỘI ' })];
		expect(messagesFor(question({ answers }))).toEqual(['Two answers say “HÀ NỘI”.']);
	});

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

	it('mirrors the shared backend question rules', () => {
		const errors = validateForPublish({
			title: 'Maths',
			questions: [
				question(),
				question({
					text: '',
					points: 0,
					timeLimitSeconds: 601,
					answers: [answer()],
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

	it('needs exactly one correct single-choice answer', () => {
		expect(
			messagesFor(
				question({
					answers: [answer({ text: 'a', isCorrect: true }), answer({ text: 'b', isCorrect: true })],
				}),
			),
		).toEqual(['A single-choice question must have exactly one correct answer.']);
	});

	it('needs a correct multiple-choice answer', () => {
		expect(
			messagesFor(
				question({
					questionType: 'MultipleChoice',
					answers: [answer({ text: 'a' }), answer({ text: 'b' })],
				}),
			),
		).toEqual(['A multiple-choice question must have at least one correct answer.']);
	});

	it('needs exactly two true/false answers', () => {
		expect(
			messagesFor(
				question({
					questionType: 'TrueFalse',
					answers: [
						answer({ text: 'True', isCorrect: true }),
						answer({ text: 'False' }),
						answer({ text: 'Maybe' }),
					],
				}),
			),
		).toEqual(['A true/false question must have exactly 2 answers.']);
	});

	it('accepts one fill-in-the-blank answer', () => {
		expect(
			messagesFor(
				question({
					questionType: 'FillInTheBlank',
					answers: [answer({ text: 'Paris', isCorrect: true })],
				}),
			),
		).toEqual([]);
	});

	it('ignores an empty accepted answer row on fill in the blank', () => {
		expect(
			messagesFor(
				question({
					questionType: 'FillInTheBlank',
					answers: [
						answer({ text: 'Tokyo', isCorrect: true }),
						answer({ text: '  ', isCorrect: true }),
					],
				}),
			),
		).toEqual([]);
	});

	it('still needs one accepted answer when every fill-in-the-blank row is empty', () => {
		expect(
			messagesFor(
				question({
					questionType: 'FillInTheBlank',
					answers: [answer({ text: '', isCorrect: true })],
				}),
			),
		).toContain('A fill-in-the-blank question must have at least 1 accepted answer.');
	});

	it('needs match text on every matching pair', () => {
		expect(
			messagesFor(
				question({
					questionType: 'Matching',
					answers: [answer({ text: 'H', matchText: 'Hydrogen' }), answer({ text: 'O' })],
				}),
			),
		).toEqual(['Every matching pair must have both left text and match text.']);
	});

	it('needs two ordering items', () => {
		expect(
			messagesFor(question({ questionType: 'Ordering', answers: [answer({ text: 'first' })] })),
		).toEqual(['An ordering question must have at least 2 items.']);
	});
});

describe('publishErrorFieldPath', () => {
	it('points answer errors at the first blank answer', () => {
		const values = {
			title: 'Maths',
			questions: [question({ answers: [answer({ text: 'a', isCorrect: true }), answer()] })],
		};
		expect(
			publishErrorFieldPath({ questionIndex: 0, field: 'answers', message: '' }, values),
		).toBe('questions.0.answers.1.text');
		expect(
			publishErrorFieldPath({ questionIndex: null, field: 'title', message: '' }, values),
		).toBe('title');
	});

	it('points matching errors at the first missing match text', () => {
		const values = {
			title: 'Maths',
			questions: [
				question({
					questionType: 'Matching',
					answers: [answer({ text: 'a', matchText: 'x' }), answer({ text: 'b' })],
				}),
			],
		};
		expect(
			publishErrorFieldPath({ questionIndex: 0, field: 'answers', message: '' }, values),
		).toBe('questions.0.answers.1.matchText');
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

describe('mergePublishErrors', () => {
	it('drops duplicates reported by both sides', () => {
		const error = { questionIndex: 0, field: 'text', message: 'A question must have text.' };
		expect(mergePublishErrors([error], [{ ...error, isBroken: false }])).toHaveLength(1);
	});
});
