import type { PublishValidationError } from '@/shared/api/api-error';
import type {
	QuizStudioFormValues,
	StudioQuestionValues,
} from '../configurations/quiz-studio.schema';

/**
 * Mirrors the backend publish rules: `Quiz.GetPublishErrors`, `Question.FindProblems` and the
 * per-type `IQuestionValidator`s. The backend answer is final: `GET quizzes/{id}/publish-validation`
 * adds the reference checks (inactive subject, grade, curriculum or topic) the client cannot see.
 * Ordering takes `orderIndex` from the row position, so its index rule cannot fail here.
 */
export const PUBLISH_RULES = {
	minAnswers: 2,
	minTimeLimitSeconds: 5,
	maxTimeLimitSeconds: 600,
} as const;

type PublishInput = Pick<QuizStudioFormValues, 'title' | 'questions'>;
type Answers = StudioQuestionValues['answers'];

/**
 * The answer rows a question saves with. A fill-in-the-blank question drops empty accepted
 * answers (the editor always offers one), so a spare row does not block publishing.
 */
export function answersToSave(
	question: Pick<StudioQuestionValues, 'questionType' | 'answers'>,
): Answers {
	const answers = question.answers ?? [];
	return question.questionType === 'FillInTheBlank'
		? answers.filter((a) => a.text?.trim())
		: answers;
}

function duplicateAnswerIndex(answers: Answers) {
	const seen = new Set<string>();
	return answers.findIndex((answer) => {
		const key = answer.text?.trim().toUpperCase();
		if (!key) return false;
		if (seen.has(key)) return true;
		seen.add(key);
		return false;
	});
}

const correctCount = (answers: Answers) => answers.filter((a) => a.isCorrect).length;

/** Per-type answer rules, worded as the backend words them. */
function typeProblems(question: Pick<StudioQuestionValues, 'questionType' | 'answers'>): string[] {
	const answers = answersToSave(question);
	const min = PUBLISH_RULES.minAnswers;
	const problems: string[] = [];
	switch (question.questionType) {
		case 'SingleChoice':
			if (answers.length < min)
				problems.push(`A single-choice question must have at least ${min} answers.`);
			if (correctCount(answers) !== 1)
				problems.push('A single-choice question must have exactly one correct answer.');
			break;
		case 'MultipleChoice':
			if (answers.length < min)
				problems.push(`A multiple-choice question must have at least ${min} answers.`);
			if (correctCount(answers) < 1)
				problems.push('A multiple-choice question must have at least one correct answer.');
			break;
		case 'TrueFalse':
			if (answers.length !== 2)
				problems.push('A true/false question must have exactly 2 answers.');
			if (correctCount(answers) !== 1)
				problems.push('A true/false question must have exactly one correct answer.');
			break;
		case 'FillInTheBlank':
			if (answers.length < 1)
				problems.push('A fill-in-the-blank question must have at least 1 accepted answer.');
			if (correctCount(answers) < 1)
				problems.push(
					'A fill-in-the-blank question must mark at least one accepted answer as correct.',
				);
			break;
		case 'Matching':
			if (answers.length < min)
				problems.push(`A matching question must have at least ${min} pairs.`);
			if (answers.some((a) => !a.matchText?.trim()))
				problems.push('Every matching pair must have both left text and match text.');
			break;
		case 'Ordering':
			if (answers.length < min)
				problems.push(`An ordering question must have at least ${min} items.`);
			break;
	}
	return problems;
}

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
		const answers = answersToSave(q);
		if (answers.some((a) => !a.text?.trim())) add('answers', 'An answer must have text.');
		const duplicate = duplicateAnswerIndex(answers);
		if (duplicate >= 0) add('answers', `Two answers say “${answers[duplicate].text.trim()}”.`);
		for (const message of typeProblems(q)) add('answers', message);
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
			const question = values.questions?.[error.questionIndex];
			const answers = question?.answers ?? [];
			const duplicate = duplicateAnswerIndex(answers);
			if (duplicate >= 0 && error.message.startsWith('Two answers say')) {
				return `${base}.answers.${duplicate}.text`;
			}
			const blank = answers.findIndex((a) => !a.text?.trim());
			if (blank >= 0) return `${base}.answers.${blank}.text`;
			if (question?.questionType === 'Matching') {
				const noMatch = answers.findIndex((a) => !a.matchText?.trim());
				if (noMatch >= 0) return `${base}.answers.${noMatch}.matchText`;
			}
			return answers.length > 0 ? `${base}.answers.0.text` : null;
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

/** Keeps one copy of each error when client and backend report the same problem. */
export function mergePublishErrors(
	...lists: PublishValidationError[][]
): PublishValidationError[] {
	const seen = new Set<string>();
	const merged: PublishValidationError[] = [];
	for (const error of lists.flat()) {
		const key = `${error.questionIndex ?? 'quiz'}|${error.field}|${error.message}`;
		if (seen.has(key)) continue;
		seen.add(key);
		merged.push(error);
	}
	return merged;
}
