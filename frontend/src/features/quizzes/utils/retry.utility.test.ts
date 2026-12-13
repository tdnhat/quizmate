import { describe, expect, it } from 'vitest';
import type { ResultResponse } from '../models/response/result.response';
import { missedQuestions, retryQuiz } from './retry.utility';

const original = {
	id: 55,
	userId: 8,
	source: 'Solo',
	answersRevealed: true,
	canRetryMissed: true,
	assignmentId: null,
	quiz: {
		title: 'Geography',
		publishedId: 44,
		questions: [
			{ id: 1, questionType: 'SingleChoice', answers: [] },
			{
				id: 2,
				questionType: 'FillInTheBlank',
				answers: [{ id: 20, text: 'London', isCorrect: true }],
				explanation: 'England',
			},
			{
				id: 3,
				questionType: 'SingleChoice',
				answers: [
					{ id: 30, text: 'Paris', isCorrect: true },
					{ id: 31, text: 'Roma', isCorrect: false },
				],
			},
			{ id: 4, questionType: 'SingleChoice', answers: [] },
		],
	},
	resultAnswers: [
		{ questionId: 1, isCorrect: true },
		{ questionId: 2, isCorrect: false },
		{ questionId: 3, isCorrect: false },
	],
} as unknown as ResultResponse;

describe('Retry missed questions', () => {
	it('keeps only incorrect answers in publication order and strips grading details', () => {
		const quiz = retryQuiz(original, 8);
		expect(quiz?.publishedId).toBe(44);
		expect(quiz?.questionCount).toBe(2);
		expect(quiz?.questions.map((q) => q.id)).toEqual([2, 3]);
		expect(quiz?.questions[0].answers).toEqual([]);
		expect(quiz?.questions[0]).not.toHaveProperty('explanation');
		expect(quiz?.questions[1].answers[0]).toEqual({ id: 30, text: 'Paris' });
		expect(original.quiz.questions).toHaveLength(4);
	});
	it('excludes another user, unreleased results, assignments, retries and perfect scores', () => {
		expect(missedQuestions(original, 9)).toHaveLength(0);
		for (const patch of [
			{ canRetryMissed: undefined },
			{ answersRevealed: false },
			{ assignmentId: 3 },
			{ source: 'Assignment' },
			{ source: 'Retry' },
			{ resultAnswers: [] },
		])
			expect(retryQuiz({ ...original, ...patch }, 8)).toBeUndefined();
	});
});
