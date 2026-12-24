import { afterEach, expect, it, vi } from 'vitest';
import { createInitialState } from '../hooks/use-take-quiz-state';
import type { TakeQuizResponse } from '../models/response/quiz.response';
import {
	clearPractice,
	readPractice,
	restorePractice,
	savePractice,
} from './practice-draft.utility';

const quiz = {
	id: 5,
	publishedId: 51,
	title: 'Fractions',
	timeMinutes: null,
	questions: [{ id: 7, timeLimitSeconds: null }],
} as TakeQuizResponse;
const state = createInitialState();
state.answers[7] = { kind: 'choice', answerIds: [2] };
state.flaggedQuestionIds = [7];

afterEach(() => sessionStorage.clear());

it('restores only the same user and publication, then clears submitted work', () => {
	expect(savePractice(1, quiz, state, 12000)).toBe(true);
	expect(readPractice(1)?.questionCount).toBe(quiz.questions.length);
	expect(readPractice(2)).toBeNull();
	expect(restorePractice(1, { ...quiz, publishedId: 52 })).toBeNull();
	expect(restorePractice(1, quiz)).toEqual({ state, elapsedMs: 12000 });
	clearPractice(1, 5);
	expect(readPractice(1)).toBeNull();
});

it('does not save timed practice or unpublished quizzes', () => {
	expect(savePractice(1, { ...quiz, timeMinutes: 1 }, state, 0)).toBe(false);
	expect(savePractice(1, { ...quiz, publishedId: null }, state, 0)).toBe(false);
	expect(
		savePractice(
			1,
			{ ...quiz, questions: [{ ...quiz.questions[0], timeLimitSeconds: 30 }] },
			state,
			0,
		),
	).toBe(false);
	expect(readPractice(1)).toBeNull();
});

it('expires an unfinished practice after a day', () => {
	vi.useFakeTimers();
	try {
		expect(savePractice(1, quiz, state, 3000)).toBe(true);
		vi.advanceTimersByTime(24 * 60 * 60 * 1000);
		expect(readPractice(1)).toBeNull();
	} finally {
		vi.useRealTimers();
	}
});
