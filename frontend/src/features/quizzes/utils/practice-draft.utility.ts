import { z } from 'zod';
import { PRACTICE_DRAFT_KEY } from '@/shared/auth/token-storage';
import type { TakeQuizState } from '../hooks/use-take-quiz-state';
import type { TakeQuizResponse } from '../models/response/quiz.response';

const id = z.number().int().positive();
const answer = z.discriminatedUnion('kind', [
	z.object({ kind: z.literal('text'), text: z.string() }),
	z.object({ kind: z.literal('choice'), answerIds: z.array(id) }),
	z.object({ kind: z.literal('ordering'), answerIds: z.array(id) }),
	z.object({ kind: z.literal('matching'), matches: z.record(z.string(), z.string()) }),
]);
const draftSchema = z.object({
	userId: id,
	quizId: id,
	publishedId: id,
	title: z.string(),
	questionCount: id.optional(),
	elapsedMs: z.number().int().nonnegative(),
	savedAt: z.number(),
	index: z.number().int().nonnegative(),
	answers: z.record(z.string(), answer),
	flags: z.array(id),
});

export function readPractice(userId: number) {
	try {
		const raw = sessionStorage.getItem(PRACTICE_DRAFT_KEY);
		if (!raw) return null;
		const draft = draftSchema.parse(JSON.parse(raw));
		if (Date.now() - draft.savedAt >= 24 * 60 * 60 * 1000) {
			sessionStorage.removeItem(PRACTICE_DRAFT_KEY);
			return null;
		}
		return draft.userId === userId ? draft : null;
	} catch {
		return null;
	}
}

export function clearPractice(userId: number, quizId: number) {
	try {
		if (readPractice(userId)?.quizId === quizId) sessionStorage.removeItem(PRACTICE_DRAFT_KEY);
	} catch {
		// A storage failure must never interrupt submission.
	}
}

export function canResume(quiz: TakeQuizResponse) {
	return (
		!!quiz.publishedId && !quiz.timeMinutes && !quiz.questions.some((q) => q.timeLimitSeconds)
	);
}

export function restorePractice(userId: number, quiz: TakeQuizResponse) {
	const draft = readPractice(userId);
	if (
		!draft ||
		!canResume(quiz) ||
		draft.quizId !== quiz.id ||
		draft.publishedId !== quiz.publishedId
	)
		return null;
	const ids = new Set(quiz.questions.map((q) => q.id));
	if (draft.index >= ids.size || Object.keys(draft.answers).some((key) => !ids.has(Number(key))))
		return null;
	const state: TakeQuizState = {
		currentIndex: draft.index,
		answers: draft.answers,
		flaggedQuestionIds: draft.flags,
		confirmOpen: false,
	};
	return { state, elapsedMs: draft.elapsedMs };
}

export function savePractice(
	userId: number,
	quiz: TakeQuizResponse,
	state: TakeQuizState,
	elapsedMs: number,
) {
	if (!canResume(quiz)) return false;
	try {
		sessionStorage.setItem(
			PRACTICE_DRAFT_KEY,
			JSON.stringify({
				userId,
				quizId: quiz.id,
				publishedId: quiz.publishedId,
				title: quiz.title,
				questionCount: quiz.questions.length || undefined,
				index: state.currentIndex,
				answers: state.answers,
				flags: state.flaggedQuestionIds,
				elapsedMs: Math.max(0, elapsedMs),
				savedAt: Date.now(),
			}),
		);
		return true;
	} catch {
		return false;
	}
}
