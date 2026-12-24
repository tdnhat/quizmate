import { describe, expect, it } from 'vitest';
import type { StudioQuestionValues } from '../configurations/quiz-studio.schema';
import { createEmptyAnswer, createEmptyQuestion } from '../mappers/quiz-studio-form.mapper';
import {
	advancedSaveErrors,
	answerFieldIssues,
	answerSaveErrors,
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

	it('routes a blank variant with an explanation to its own row, past spare rows', () => {
		const values = { title: 'Quiz', questions: [question({
			questionType: 'FillInTheBlank',
			answers: [
				answer({ text: 'Paris', isCorrect: true }),
				answer(),
				answer({ text: ' ', explanation: 'Keep this' }),
			],
		})] };
		const errors = validateForPublish(values);
		expect(errors).toHaveLength(1);
		expect(publishErrorFieldPath(errors[0], values)).toBe('questions.0.answers.2.text');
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
		).toEqual(['A fill-in-the-blank question must have at least 1 accepted answer.']);
	});

	it('requires a correct flag when a fill-in-the-blank row has text but is unmarked', () => {
		expect(
			messagesFor(
				question({
					questionType: 'FillInTheBlank',
					answers: [answer({ text: 'Hanoi', isCorrect: false })],
				}),
			),
		).toEqual([
			'A fill-in-the-blank question must mark at least one accepted answer as correct.',
		]);
	});

	it('requires two matching rows with distinct left items but permits repeated right text', () => {
		const first = answer({ text: 'A', matchText: 'Same' });
		const check = (text?: string) => messagesFor(question({
			questionType: 'Matching',
			answers: text ? [first, answer({ text, matchText: 'Same' })] : [first],
		}));
		expect(check()).toContain('A matching question must have at least 2 pairs.');
		expect(check('a')).toContain('Two answers say “a”.');
		expect(check('B')).toEqual([]);
	});

	it.each([
		['', 'x', ['answers.0.text']],
		['a', '', ['answers.0.matchText']],
		['', '', ['answers.0.text', 'answers.0.matchText']],
	] as const)('reports one pair issue for left "%s" and right "%s"', (text, matchText, targets) => {
		const q = question({ questionType: 'Matching', answers: [
			answer({ text, matchText }), answer({ text: 'b', matchText: 'y' }),
		] });
		const values = { title: 'Quiz', questions: [q] };
		const errors = validateForPublish(values);
		expect(errors).toHaveLength(1);
		expect(answerFieldIssues(q, errors)[0].targets).toEqual(targets);
		expect(publishErrorFieldPath(errors[0], values)).toBe(`questions.0.${targets[0]}`);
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

it('maps advanced save errors only for existing questions and leaves filtered answer indices alone', () => {
	expect(advancedSaveErrors({
		'Questions[1].AudioUrl': ['Too long'],
		'questions.0.timeLimitSeconds': ['Too short'],
		'Questions[0].Answers[1].Text': ['Wrong row'],
		'Questions[5].TopicId': ['Missing question'],
	}, 2)).toEqual([
		{ questionIndex: 1, field: 'audioUrl', message: 'Too long' },
		{ questionIndex: 0, field: 'timeLimitSeconds', message: 'Too short' },
	]);
});

it('maps server fields through submitted indices, ignoring unknown rows and unsupported properties', () => {
	const issues = answerSaveErrors({
		'Questions[0].Answers[1].Text': ['Too long'],
		'questions.1.answers.0.matchText': ['Invalid right item'],
		'questions.0.answers.2.text': ['Not submitted'],
		'Questions[7].Answers[0].Text': ['Unknown question'],
		'Questions[0].Answers[0].Extra': ['Unknown property'],
	}, [[0, 2], [0]]);
	expect(issues).toEqual([
		{ questionIndex: 0, field: 'answers.2.text', message: 'Too long' },
		{ questionIndex: 1, field: 'answers.0.matchText', message: 'Invalid right item' },
	]);
	const q = question({ questionType: 'FillInTheBlank', answers: [answer(), answer(), answer()] });
	expect(publishErrorFieldPath(issues[0], { title: 'Test', questions: [q] })).toBe('questions.0.answers.2.text');
	expect(answerFieldIssues(q, [issues[0]])).toEqual([{ message: 'Too long', targets: ['answers.2.text'] }]);
});

it('keeps duplicate labels separate from the single issue covering all missing pair fields', () => {
	const q = question({ questionType: 'FillInTheBlank', answers: [
		answer({ text: 'One', isCorrect: true }), answer(), answer({ text: ' one ' }),
	] });
	const errors = () => answerFieldIssues(q, validateForPublish({ title: 'Test', questions: [q] }));
	expect(errors()[0].targets).toEqual(['answers.0.text', 'answers.2.text']);
	q.questionType = 'Matching';
	q.answers[1].matchText = 'Right';
	expect(errors().map((issue) => issue.targets)).toEqual([
		['answers.0.text', 'answers.2.text'], ['answers.0.matchText', 'answers.1.text', 'answers.2.matchText'],
	]);
});

describe('publishErrorFieldPath', () => {
	it.each(['points', 'timeLimitSeconds', 'topicId', 'cognitiveLevel', 'audioUrl', 'explanation'])(
		'resolves the hidden %s field within its question',
		(field) => {
			expect(publishErrorFieldPath(
				{ questionIndex: 1, field, message: 'Invalid' },
				{ title: 'Quiz', questions: [question(), question()] },
			)).toBe('questions.1.' + field);
		},
	);

	it('distinguishes missing choices from blank text in the same answer group', () => {
		const values = { title: 'Quiz', questions: [question({ answers: [answer(), answer()] })] };
		const errors = validateForPublish(values);
		expect(errors.map((issue) => publishErrorFieldPath(issue, values))).toEqual([
			'questions.0.answers.0.text', 'questions.0.answers.0.isCorrect',
		]);
	});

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

	it('targets the first input for an empty fill-in-the-blank question', () => {
		const q = question({
			questionType: 'FillInTheBlank',
			answers: [answer({ text: '', isCorrect: true })],
		});
		const errors = validateForPublish({ title: 'Maths', questions: [q] });
		expect(answerFieldIssues(q, errors)).toEqual([
			{
				message: 'A fill-in-the-blank question must have at least 1 accepted answer.',
				targets: ['answers.0.text'],
			},
		]);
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
