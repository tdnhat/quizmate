import { localize } from '@/lib/language';
import type { TakeQuizResponse } from '../models/response/quiz.response';
import type {
	AnswerableQuestion,
	AnswerFields,
	AnswerValue,
} from '../models/view/answer-input.model';

/** Display label for stored answer texts; localizes canonical True/False values. */
export function formatAnswerText(questionType: string, text: string): string {
	if (questionType !== 'TrueFalse') return text;
	if (text === 'True') return localize('True', 'Đúng');
	if (text === 'False') return localize('False', 'Sai');
	return text;
}

export function prepareQuestions(quiz: TakeQuizResponse, assigned = false): AnswerableQuestion[] {
	return quiz.questions.map(({ id, questionType, answers, matchOptions }) => ({
		id,
		questionType,
		// Solo receives the solution order. Shuffle once before preview or play.
		answers: !assigned && questionType === 'Ordering' ? seededShuffle(answers, id) : answers,
		matchOptions: matchOptions ?? [],
	}));
}

/**
 * Request fields for one answer, per the backend graders (`QuizMate.Domain/Quizzes/Grading`),
 * or null when nothing gradable was entered (the question then counts as unanswered).
 */
export function toAnswerFields(
	question: Pick<AnswerableQuestion, 'questionType' | 'answers'>,
	value: AnswerValue | undefined,
): AnswerFields | null {
	if (!value) return null;
	switch (question.questionType) {
		case 'SingleChoice':
		case 'TrueFalse':
			return value.kind === 'choice' && value.answerIds.length === 1
				? { answerId: value.answerIds[0] }
				: null;
		case 'MultipleChoice':
			return value.kind === 'choice' && value.answerIds.length > 0
				? { selectedAnswerIds: [...value.answerIds] }
				: null;
		case 'FillInTheBlank':
			return value.kind === 'text' && value.text.trim() ? { textAnswer: value.text } : null;
		case 'Matching': {
			if (value.kind !== 'matching') return null;
			const pairs = question.answers
				.filter((answer) => value.matches[answer.id]?.trim())
				.map((answer) => ({ answerId: answer.id, matchedText: value.matches[answer.id] }));
			return pairs.length > 0 ? { matchingPairs: pairs } : null;
		}
		case 'Ordering':
			// The grader needs every item exactly once.
			return value.kind === 'ordering' && value.answerIds.length === question.answers.length
				? { orderedAnswerIds: [...value.answerIds] }
				: null;
		default:
			return null;
	}
}

export function isAnswered(
	question: Pick<AnswerableQuestion, 'questionType' | 'answers'>,
	value: AnswerValue | undefined,
): boolean {
	if (question.questionType === 'Matching') {
		if (value?.kind !== 'matching') return false;
		return (
			question.answers.length > 0 &&
			question.answers.every((answer) => Boolean(value.matches[answer.id]?.trim()))
		);
	}
	return toAnswerFields(question, value) !== null;
}

/** Next value after a participant picks a choice: replaces for single answer types, toggles for multiple choice. */
export function pickChoice(
	questionType: string,
	current: AnswerValue | undefined,
	answerId: number,
): AnswerValue {
	const selected = current?.kind === 'choice' ? current.answerIds : [];
	if (questionType !== 'MultipleChoice') return { kind: 'choice', answerIds: [answerId] };
	return {
		kind: 'choice',
		answerIds: selected.includes(answerId)
			? selected.filter((id) => id !== answerId)
			: [...selected, answerId],
	};
}

/** Moves one item of an ordering answer up (-1) or down (+1). */
export function moveOrderingItem(answerIds: number[], index: number, delta: -1 | 1): number[] {
	const target = index + delta;
	if (target < 0 || target >= answerIds.length) return answerIds;
	const next = [...answerIds];
	[next[index], next[target]] = [next[target], next[index]];
	return next;
}

/**
 * Stable shuffle seeded by a number. Solo attempts load ordering items in their correct order,
 * so the take screen shuffles them; the same question always shuffles the same way.
 */
export function seededShuffle<T>(items: T[], seed: number): T[] {
	const result = [...items];
	let state = Math.abs(Math.trunc(seed)) % 4294967296 || 1;
	for (let i = result.length - 1; i > 0; i -= 1) {
		state = (state * 1664525 + 1013904223) % 4294967296;
		const j = state % (i + 1);
		[result[i], result[j]] = [result[j], result[i]];
	}
	if (result.length > 1 && result.every((item, idx) => item === items[idx])) {
		result.push(result.shift() as T);
	}
	return result;
}

/** `ResultAnswerResponse.submittedPayload`, as the graders serialise it. */
export interface SubmittedPayload {
	selectedAnswerIds: number[];
	text: string | null;
	pairs: { answerId: number; matchedText: string }[];
	orderedAnswerIds: number[];
}

export function parseSubmittedPayload(payload: string | null | undefined): SubmittedPayload {
	const empty: SubmittedPayload = {
		selectedAnswerIds: [],
		text: null,
		pairs: [],
		orderedAnswerIds: [],
	};
	if (!payload) return empty;
	let raw: unknown;
	try {
		raw = JSON.parse(payload);
	} catch {
		return empty; // An unreadable payload shows as no answer; the score still comes from the backend.
	}
	if (!raw || typeof raw !== 'object') return empty;
	const data = raw as Record<string, unknown>;
	const numbers = (value: unknown) =>
		Array.isArray(value) ? value.filter((item): item is number => typeof item === 'number') : [];
	const selected =
		typeof data.selectedAnswerId === 'number'
			? [data.selectedAnswerId]
			: numbers(data.selectedAnswerIds);
	const pairs = Array.isArray(data.pairs)
		? data.pairs
				.filter(
					(pair): pair is { answerId: number; matchedText?: string | null } =>
						Boolean(pair) && typeof (pair as { answerId?: unknown }).answerId === 'number',
				)
				.map((pair) => ({ answerId: pair.answerId, matchedText: pair.matchedText ?? '' }))
		: [];
	return {
		selectedAnswerIds: selected,
		text: typeof data.text === 'string' ? data.text : null,
		pairs,
		orderedAnswerIds: numbers(data.orderedAnswerIds),
	};
}
