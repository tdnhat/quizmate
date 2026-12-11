import type { PublishValidationError } from '@/shared/api/api-error';
import type { QuizStudioFormValues } from '../configurations/quiz-studio.schema';

/** Mirrors the backend publish rules (`Quiz.GetPublishErrors`, `Question.FindProblems`). The backend answer is final. */
export const PUBLISH_RULES = {
	minAnswers: 2,
	minTimeLimitSeconds: 5,
	maxTimeLimitSeconds: 600,
} as const;

type PublishInput = Pick<QuizStudioFormValues, 'title' | 'questions'>;

/** Every reason the draft cannot be published, in the backend's shape. `questionIndex` is null for quiz details. */
export function validateForPublish(values: PublishInput): PublishValidationError[] {
	const errors: PublishValidationError[] = [];
	if (!values.title?.trim()) {
		errors.push({ questionIndex: null, field: 'title', message: 'A quiz must have a title.' });
	}
	const questions = values.questions ?? [];
	if (questions.length === 0) {
		errors.push({
			questionIndex: null,
			field: 'questions',
			message: 'A quiz must have at least one question before publishing.',
		});
	}
	questions.forEach((q, questionIndex) => {
		const add = (field: string, message: string) =>
			errors.push({ questionIndex, field, message });
		if (!q.text?.trim()) add('text', 'A question must have text.');
		if (!(Number(q.points) >= 1)) add('points', 'A question must be worth at least 1 point.');
		const limit = q.timeLimitSeconds;
		if (
			limit !== null &&
			limit !== undefined &&
			(limit < PUBLISH_RULES.minTimeLimitSeconds || limit > PUBLISH_RULES.maxTimeLimitSeconds)
		) {
			add(
				'timeLimitSeconds',
				`A question time limit must be between ${PUBLISH_RULES.minTimeLimitSeconds} and ${PUBLISH_RULES.maxTimeLimitSeconds} seconds.`,
			);
		}
		const answers = q.answers ?? [];
		if (answers.length < PUBLISH_RULES.minAnswers) {
			add('answers', `A question must have at least ${PUBLISH_RULES.minAnswers} answers.`);
		}
		if (answers.some((a) => !a.text?.trim())) add('answers', 'An answer must have text.');
		if (!answers.some((a) => a.isCorrect))
			add('answers', 'A question must have a correct answer.');
	});
	return errors;
}

/** Form field to focus for one error, or null when no single field owns it. */
export function publishErrorFieldPath(
	error: PublishValidationError,
	values: PublishInput,
): string | null {
	if (error.questionIndex === null) {
		return error.field === 'title' ? 'title' : null;
	}
	const base = `questions.${error.questionIndex}`;
	switch (error.field) {
		case 'text':
			return `${base}.text`;
		case 'points':
			return `${base}.points`;
		case 'answers': {
			const answers = values.questions?.[error.questionIndex]?.answers ?? [];
			const blank = answers.findIndex((a) => !a.text?.trim());
			return `${base}.answers.${blank >= 0 ? blank : 0}.text`;
		}
		default:
			return null;
	}
}

/** Groups errors by question; the quiz-level group (`null`) comes first. */
export function groupPublishErrors(
	errors: PublishValidationError[],
): Array<{ questionIndex: number | null; errors: PublishValidationError[] }> {
	const groups = new Map<number | null, PublishValidationError[]>();
	for (const error of errors) {
		const key = error.questionIndex ?? null;
		groups.set(key, [...(groups.get(key) ?? []), error]);
	}
	return [...groups.entries()]
		.sort(([a], [b]) => (a === null ? -1 : b === null ? 1 : a - b))
		.map(([questionIndex, list]) => ({ questionIndex, errors: list }));
}
