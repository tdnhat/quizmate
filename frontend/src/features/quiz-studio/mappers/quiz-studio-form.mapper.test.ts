import { describe, expect, it } from 'vitest';
import {
	answersForTypeChange,
	createEmptyAnswer,
	createEmptyQuestion,
	toFormValues,
	toGradingConfig,
	toSaveDraftRequest,
} from './quiz-studio-form.mapper';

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

	it('marks every fill-in-the-blank answer as accepted', () => {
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
		expect(toSaveDraftRequest(values).questions[0]?.answers[0]?.isCorrect).toBe(true);
	});

	it('drops empty fill-in-the-blank rows but keeps empty rows of other types', () => {
		const values = {
			...toFormValues(),
			title: 'Quiz',
			subjectId: 4,
			questions: [
				{
					...createEmptyQuestion('FillInTheBlank'),
					answers: [createEmptyAnswer({ text: 'Tokyo' }), createEmptyAnswer({ text: ' ' })],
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
			caseSensitive: true,
		});
	});

	it('returns null when nothing is configured', () => {
		expect(toGradingConfig(createEmptyQuestion('SingleChoice'))).toBeNull();
	});
});

describe('answersForTypeChange', () => {
	it('turns any answers into one correct True and a False', () => {
		const answers = answersForTypeChange(
			[createEmptyAnswer({ id: 7, text: 'a' }), createEmptyAnswer({ text: 'b', isCorrect: true })],
			'TrueFalse',
		);
		expect(answers.map((a) => [a.id, a.text, a.isCorrect])).toEqual([
			[7, 'True', false],
			[null, 'False', true],
		]);
	});

	it('keeps only the first correct answer for single choice', () => {
		const answers = answersForTypeChange(
			[
				createEmptyAnswer({ text: 'a', isCorrect: true }),
				createEmptyAnswer({ text: 'b', isCorrect: true }),
			],
			'SingleChoice',
		);
		expect(answers.map((a) => a.isCorrect)).toEqual([true, false]);
	});
});
