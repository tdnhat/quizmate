import { studioQuestionSchema } from '../configurations/quiz-studio.schema';
import { reconcileDraftIds } from '../utils/reconcile-draft-ids.utility';
import { describe, expect, it } from 'vitest';
import { validateForPublish } from '../utils/validate-for-publish.utility';
import {
	prepareDraftSave,
	toStudioQuestion,
	fromGeneratedDraft,
	toGenerateQuizRequest,
	createEmptyAnswer,
	createEmptyQuestion,
	duplicateQuestion,
	toFormValues,
	toGradingConfig,
	toSaveDraftRequest,
} from './quiz-studio-form.mapper';

it('duplicates content without reusing draft or answer identities', () => {
	const source = createEmptyQuestion('Matching');
	source.id = 12;
	source.answers[0].id = 34;
	source.answers[0].matchText = 'Pair';
	const copy = duplicateQuestion(source);
	expect(copy.id).toBeNull();
	expect(copy.clientKey).not.toBe(source.clientKey);
	expect(copy.answers[0].matchText).toBe('Pair');
	copy.answers.forEach((answer, index) => {
		expect(answer.id).toBeNull();
		expect(answer.clientKey).not.toBe(source.answers[index].clientKey);
	});
	expect(source.answers[0].id).toBe(34);
});

describe('toSaveDraftRequest', () => {
	it('sends the stage as a number and ordering positions as orderIndex', () => {
		const values = {
			...toFormValues(),
			title: ' Chemistry ',
			subjectId: 4,
			educationStage: 'LowerSecondary' as const,
			questions: [
				{
					...createEmptyQuestion('Ordering'),
					text: 'Order by mass',
					answers: [createEmptyAnswer({ text: 'H' }), createEmptyAnswer({ text: 'He' })],
				},
			],
		};
		const request = toSaveDraftRequest(values);
		expect(request.title).toBe('Chemistry');
		expect(request.educationStage).toBe(1);
		expect(request.questions[0]?.answers.map((a) => a.orderIndex)).toEqual([0, 1]);
	});

	it('defaults new variants to accepted but respects explicit false even without an ID', () => {
		expect(createEmptyQuestion('FillInTheBlank').answers[0].isCorrect).toBe(true);
		const values = {
			...toFormValues(),
			subjectId: 4,
			questions: [
				{
					...createEmptyQuestion('FillInTheBlank'),
					answers: [createEmptyAnswer({ text: 'Paris', isCorrect: false })],
				},
			],
		};
		expect(toSaveDraftRequest(values).questions[0]?.answers[0]?.isCorrect).toBe(false);
	});

	it('drops empty fill-in-the-blank rows but keeps empty rows of other types', () => {
		const values = {
			...toFormValues(),
			title: 'Quiz',
			subjectId: 4,
			questions: [
				{
					...createEmptyQuestion('FillInTheBlank'),
					answers: [
						createEmptyAnswer({ text: 'Tokyo' }),
						createEmptyAnswer({ text: ' ' }),
					],
				},
				createEmptyQuestion('SingleChoice'),
			],
		};
		const [blank, choice] = toSaveDraftRequest(values).questions;
		expect(blank?.answers.map((a) => a.text)).toEqual(['Tokyo']);
		expect(choice?.answers).toHaveLength(2);
	});
});

describe('toGradingConfig', () => {
	it('keeps keys the studio does not edit', () => {
		const question = {
			...createEmptyQuestion('FillInTheBlank'),
			caseSensitive: true,
			gradingConfig: '{"trimWhitespace":false,"allowPartialCredit":true}',
		};
		expect(JSON.parse(toGradingConfig(question) ?? '{}')).toEqual({
			trimWhitespace: false,
			allowPartialCredit: true,
			caseSensitive: true,
		});
	});

	it('returns null when nothing is configured', () => {
		expect(toGradingConfig(createEmptyQuestion('SingleChoice'))).toBeNull();
	});
});

describe('draft save round trip', () => {
	it.each([0, 1, 2])('maps IDs around an omitted row at index %i', (position) => {
		const values = toFormValues();
		const q = createEmptyQuestion('FillInTheBlank');
		q.answers = [
			createEmptyAnswer({ text: 'A', isCorrect: true, explanation: 'first' }),
			createEmptyAnswer({ text: 'B', isCorrect: true, explanation: 'second' }),
		];
		q.answers.splice(position, 0, createEmptyAnswer({ id: 99, text: '  ', isCorrect: true }));
		values.questions = [q];
		const { request, sourceIndices } = prepareDraftSave(values);
		expect(request.questions[0].answers.map((a) => a.text)).toEqual(['A', 'B']);
		expect(request).not.toHaveProperty('sourceIndices');
		const saved = [{ id: 5, answerIds: [101, 102] }];
		const result = reconcileDraftIds(values.questions, sourceIndices, saved)!;
		expect(result[0].answers[position].id).toBeNull();
		expect(q.answers[position].id).toBe(99);
		result[0].answers.reverse();
		const again = toSaveDraftRequest({ ...values, questions: result });
		expect(again.questions[0]).toMatchObject({
			id: 5,
			answers: [
				{ id: 102, text: 'B', explanation: 'second' },
				{ id: 101, text: 'A', explanation: 'first' },
			],
		});
	});

	it('rejects mismatched responses and accepts an omitted starter', () => {
		const questions = [createEmptyQuestion()];
		expect(reconcileDraftIds(questions, [[0, 1]], [])).toBeNull();
		expect(reconcileDraftIds(questions, [[0, 1]], [{ id: 2, answerIds: [1] }])).toBeNull();
		expect(reconcileDraftIds(questions, [[0, 1]], [{ id: 2, answerIds: [1, 1] }])).toBeNull();
		expect(reconcileDraftIds(questions, [[0, 1]], [{ id: 2, answerIds: [1, 0] }])).toBeNull();
		expect(reconcileDraftIds([], [], [])).toEqual([]);
	});

	it('blocks silent removal of an explanation and keeps a saved non-accepted answer', () => {
		const q = createEmptyQuestion('FillInTheBlank');
		q.answers = [createEmptyAnswer({ id: 12, explanation: 'Not accepted' })];
		expect(studioQuestionSchema.safeParse(q).success).toBe(false);
		q.answers[0].text = 'alternative';
		expect(toSaveDraftRequest({ ...toFormValues(), questions: [q] }).questions[0].answers[0])
			.toMatchObject({ id: 12, isCorrect: false, explanation: 'Not accepted' });
	});

	it('keeps Matching config and metadata while editing only the question text', () => {
		const config = { CaseSensitive: true, trimWhitespace: false, AllowPartialCredit: true, custom: 7 };
		const original = {
			id: 4, questionType: 'Matching', text: 'Pairs', points: 5, topicId: 2,
			cognitiveLevel: 'Apply', contentFormat: 'PlainText', timeLimitSeconds: 30,
			imageUrl: 'https://example.org/a.png', audioUrl: 'https://example.org/a.mp3',
			explanation: 'Question note', gradingConfig: JSON.stringify(config),
			answers: [1, 2].map((id) => ({
				id, text: 'Left ' + id, matchText: 'Right ' + id, orderIndex: null,
				isCorrect: false, explanation: 'Note ' + id,
			})),
		};
		const q = toStudioQuestion(original);
		expect(q).toMatchObject({ caseSensitive: true, allowPartialCredit: true });
		const empty = toStudioQuestion({ ...original, questionType: 'FillInTheBlank', answers: [] });
		expect(empty.answers).toMatchObject([{ id: null, text: '', isCorrect: true }]);
		expect(toSaveDraftRequest({ ...toFormValues(), questions: [empty] }).questions[0].answers).toEqual([]);
		q.text = 'Revised';
		const saved = toSaveDraftRequest({ ...toFormValues(), questions: [q] }).questions[0];
		expect(saved).toMatchObject({ ...original, text: q.text });
		q.allowPartialCredit = false;
		expect(JSON.parse(toGradingConfig(q)!)).toEqual({
			CaseSensitive: true, trimWhitespace: false, custom: 7, allowPartialCredit: false,
		});
	});

	it('does not silently replace invalid grading JSON', () => {
		const q = createEmptyQuestion('Matching');
		q.gradingConfig = '{bad';
		expect(toGradingConfig(q)).toBe(q.gradingConfig);
	});
});

it('keeps the verified AI context and question metadata when saving', () => {
	const context = { curriculumId: 2, gradeId: 5 };
	const request = toGenerateQuizRequest(
		{
			title: 'History',
			difficulty: 'Beginner',
			educationStage: 'LowerSecondary',
			subjectId: 7,
			topicId: 9,
			numQuestions: 1,
			includeExplanations: true,
		},
		context,
	);
	expect(request).toMatchObject({ ...context, subjectId: 7, topicId: 9 });
	const draft = fromGeneratedDraft(
		{
			...request,
			...context,
			topicId: 9,
			educationStage: 'LowerSecondary',
			description: null,
			timeMinutes: 2,
			passingScore: 70,
			isPublic: false,
			tags: [],
			questions: [
				{
					text: 'When?',
					questionType: 'SingleChoice',
					cognitiveLevel: 'Remember',
					points: 1,
					imageUrl: null,
					explanation: 'Timeline',
					answers: [
						{ text: 'Today', isCorrect: true, explanation: null },
						{ text: 'Yesterday', isCorrect: false, explanation: null },
					],
				},
			],
		},
		{ curriculumId: null, gradeId: null },
	);
	expect(toSaveDraftRequest(draft)).toMatchObject({
		...context,
		subjectId: 7,
		primaryTopicId: 9,
		questions: [{ topicId: 9, cognitiveLevel: 'Remember', explanation: 'Timeline' }],
	});
});

it.each(['SingleChoice', 'TrueFalse', 'MultipleChoice'] as const)(
	'requires an explicit correct answer for a new %s question',
	(type) => {
		const question = createEmptyQuestion(type);
		question.text = 'Pick the second answer';
		question.answers.forEach((answer, index) => {
			answer.text ||= String(index + 1);
		});
		const input = { title: 'Bank', questions: [question] };
		expect(question.answers.some((answer) => answer.isCorrect)).toBe(false);
		expect(validateForPublish(input)).toHaveLength(1);
		question.answers[1]!.isCorrect = true;
		expect(validateForPublish(input)).toEqual([]);
	},
);
