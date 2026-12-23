import { buildMatrix, matrixCsv } from './matrix-export.utility';
import { toGradingConfig } from '../mappers/quiz-studio-form.mapper';
import { it, expect } from 'vitest';
import { examDefaults, quizStudioSchema } from '../configurations/quiz-studio.schema';
import {
	toFormValues,
	createEmptyQuestion,
	createEmptyAnswer,
} from '../mappers/quiz-studio-form.mapper';
import { moodleXml } from './moodle-export.utility';
it('requires identity for attempts and a complete, ordered window for delayed review', () => {
	const parse = (rules: object) =>
		quizStudioSchema.shape.examSettings.safeParse({ ...examDefaults, ...rules }).success;
	expect(parse({ maxAttempts: 1 })).toBe(false);
	expect(parse({ maxAttempts: 1, requireLogin: true })).toBe(true);
	expect(parse({ opensAt: '', closesAt: '' })).toBe(false);
	expect(parse({ answerRelease: 'afterClose' })).toBe(false);
	expect(
		parse({
			opensAt: '2026-12-21T03:00:00Z',
			closesAt: '2026-12-21T04:00:00Z',
			answerRelease: 'afterClose',
		}),
	).toBe(true);
	expect(parse({ showScore: false })).toBe(false);
});
it('exports escaped Moodle XML and keeps distractors out of accepted short answers', () => {
	const q = createEmptyQuestion('FillInTheBlank');
	q.text = 'a & b < c';
	q.answers = [
		createEmptyAnswer({ text: 'a & b', isCorrect: true }),
		createEmptyAnswer({ text: 'c', isCorrect: false }),
	];
	const doc = new DOMParser().parseFromString(
		moodleXml({ ...toFormValues(), questions: [q] }),
		'application/xml',
	);
	expect(doc.querySelector('parsererror')).toBeNull();
	expect(doc.querySelector('questiontext text')?.textContent).toBe(q.text);
	expect(doc.querySelectorAll('answer')).toHaveLength(1);
	expect(doc.querySelector('answer text')?.textContent).toBe('a & b');
});

it('saves code entry as a text grading option and clears it when switching to choice', () => {
	const q = { ...createEmptyQuestion('FillInTheBlank'), codeInput: true, caseSensitive: true };
	expect(JSON.parse(toGradingConfig(q)!)).toEqual({ caseSensitive: true, codeInput: true });
	q.questionType = 'SingleChoice';
	expect(JSON.parse(toGradingConfig(q)!).codeInput).toBe(false);
});

it('starts a private draft and uses the same matrix totals for CSV and screen', () => {
	expect(toFormValues().isPublic).toBe(false);
	const first = createEmptyQuestion('SingleChoice');
	first.cognitiveLevel = 'Apply';
	first.points = 3;
	const second = { ...first, points: 2 };
	const questions = [first, second];
	const matrix = buildMatrix(questions, []);
	expect(matrix.totalPoints).toBe(5);
	expect(matrix.levelTotals.Apply).toEqual({ count: 2, points: 5 });
	const csv = matrixCsv(questions, []).split('\r\n');
	expect(csv).toHaveLength(3);
	expect(csv[1]).toContain('"2 (5đ)"');
	expect(csv[2]).toMatch(/"5"$/);
});
