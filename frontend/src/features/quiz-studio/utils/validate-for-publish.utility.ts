import { answerTextKey, hasMultipleBlanks } from './fill-blank.utility';
import { QUIZ_STUDIO_MESSAGES } from '../configurations/messages.const';
import type { PublishValidationError } from '@/shared/api/api-error';
import {
	hasOrphanExplanation,
	type QuizStudioFormValues,
	type StudioQuestionValues,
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

type AnswerSource = Pick<StudioQuestionValues, 'questionType' | 'answers'>;

/** Keep payload positions and source rows together, including gaps left by spare variants. */
export function projectAnswers(question: AnswerSource) {
	return (question.answers ?? []).flatMap((answer, sourceIndex) =>
		question.questionType === 'FillInTheBlank' && !answer.text?.trim()
			? []
			: [{ answer, sourceIndex }],
	);
}

export function answersToSave(question: AnswerSource): Answers {
	return projectAnswers(question).map(({ answer }) => answer);
}

function duplicateAnswerIndex(answers: Answers) {
	const seen = new Set<string>();
	return answers.findIndex((answer) => {
		const key = answerTextKey(answer.text ?? '');
		if (!key) return false;
		if (seen.has(key)) return true;
		seen.add(key);
		return false;
	});
}

const correctCount = (answers: Answers) => answers.filter((a) => a.isCorrect).length;

const missingPair = 'Every matching pair must have both left text and match text.';
const missingAnswer = 'An answer must have text.';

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
			else if (correctCount(answers) < 1)
				problems.push(
					'A fill-in-the-blank question must mark at least one accepted answer as correct.',
				);
			break;
		case 'Matching':
			if (answers.length < min)
				problems.push(`A matching question must have at least ${min} pairs.`);
			if (answers.some((a) => !a.text?.trim() || !a.matchText?.trim())) problems.push(missingPair);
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
		if (q.questionType === 'FillInTheBlank' && hasMultipleBlanks(q.text ?? '')) {
			add('text', QUIZ_STUDIO_MESSAGES.blank.multiple);
		}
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
		if (q.answers?.some((a) => hasOrphanExplanation(q.questionType, a.text, a.explanation))) {
			add('answers', QUIZ_STUDIO_MESSAGES.blankExplanation);
		}
		const answers = answersToSave(q);
		if (q.questionType !== 'Matching' && answers.some((a) => !a.text?.trim())) add('answers', missingAnswer);
		const duplicate = duplicateAnswerIndex(answers);
		if (duplicate >= 0) add('answers', `Two answers say “${answers[duplicate].text.trim()}”.`);
		for (const message of typeProblems(q)) add('answers', message);
	});
	return errors;
}

const advancedFields = ['points', 'topicId', 'cognitiveLevel', 'timeLimitSeconds', 'audioUrl', 'explanation'];
export const isAdvancedField = (field: string) => advancedFields.includes(field);

// Translate only field paths for the request snapshot that failed. A sparse variant
// list can have a different row at the same index in the editor.
export function answerSaveErrors(
	fields: Record<string, string[]> | undefined,
	sourceIndices: number[][],
): PublishValidationError[] {
	const issues: PublishValidationError[] = [];
	for (const [key, messages] of Object.entries(fields ?? {})) {
		const path = key.replace(/\[(\d+)\]/g, '.$1');
		const match = /^questions\.(\d+)\.answers\.(\d+)\.(text|matchText)$/i.exec(path);
		if (!match) continue;
		const questionIndex = Number(match[1]);
		const source = sourceIndices[questionIndex]?.[Number(match[2])];
		if (source === undefined) continue;
		const field = `answers.${source}.${match[3].toLowerCase() === 'text' ? 'text' : 'matchText'}`;
		for (const message of messages) {
			if (message) issues.push({ questionIndex, field, message });
		}
	}
	return issues;
}

const answerPath = /^answers\.(\d+)\.(text|matchText)$/;

/** Associate each message with the affected controls, keeping group-only rules on the fieldset. */
export function answerFieldIssues(question: AnswerSource, errors: PublishValidationError[]) {
	const rows = question.answers;
	return errors.filter(({ field }) => field === 'answers' || answerPath.test(field)).map(({ field, message }) => {
		const targets: string[] = [];
		if (answerPath.test(field)) targets.push(field);
		else if (message === missingAnswer && question.questionType !== 'FillInTheBlank') {
			rows.forEach((row, i) => { if (!row.text.trim()) targets.push(`answers.${i}.text`); });
		} else if (message.startsWith('Two answers say')) {
			const duplicate = duplicateAnswerIndex(rows);
			if (duplicate >= 0) {
				const key = answerTextKey(rows[duplicate].text);
				rows.forEach((row, i) => {
					if (answerTextKey(row.text) === key) targets.push(`answers.${i}.text`);
				});
			}
		} else if (question.questionType === 'Matching' && message.includes('match text')) {
			rows.forEach((row, i) => {
				if (!row.text.trim()) targets.push(`answers.${i}.text`);
				if (!row.matchText.trim()) targets.push(`answers.${i}.matchText`);
			});
		} else if (question.questionType === 'FillInTheBlank' && message.includes('at least 1 accepted answer') && rows.length > 0) {
			targets.push('answers.0.text');
		}
		return { message, targets };
	});
}

export function advancedSaveErrors(
	fields: Record<string, string[]> | undefined,
	count: number,
): PublishValidationError[] {
	const issues: PublishValidationError[] = [];
	for (const [key, messages] of Object.entries(fields ?? {})) {
		const match = /^questions(?:\[(\d+)\]|\.(\d+))\.(\w+)$/i.exec(key);
		if (!match || !messages[0]) continue;
		const questionIndex = Number(match[1] ?? match[2]);
		const field = advancedFields.find((name) => name.toLowerCase() === match[3].toLowerCase());
		if (field && questionIndex < count) issues.push({ questionIndex, field, message: messages[0] });
	}
	return issues;
}

export function isChoiceKeyError(error: PublishValidationError, question?: StudioQuestionValues) {
	return error.field === 'answers' && !!question &&
		['SingleChoice', 'MultipleChoice', 'TrueFalse'].includes(question.questionType) &&
		error.message.endsWith(' correct answer.');
}

/** Form field to focus for one error, or null when no single field owns it. */
export function publishErrorFieldPath(
	error: PublishValidationError,
	values: PublishInput,
): string | null {
	if (error.questionIndex === null) {
		return ['title', 'description', 'passingScore', 'timeMinutes', 'gradeId', 'primaryTopicId'].includes(error.field)
			? error.field : null;
	}
	const base = `questions.${error.questionIndex}`;
	const answer = answerPath.exec(error.field);
	if (answer && values.questions[error.questionIndex]?.answers[Number(answer[1])]) {
		return `${base}.${error.field}`;
	}
	if (isAdvancedField(error.field) || error.field === 'questionType' || error.field === 'text')
		return `${base}.${error.field}`;
	switch (error.field) {
		case 'answers': {
			const question = values.questions?.[error.questionIndex];
			const answers = question?.answers ?? [];
			if (answers.length && isChoiceKeyError(error, question)) {
				return `${base}.answers.0.isCorrect`;
			}
			if (question?.questionType === 'Matching' && error.message.includes('match text')) {
				const first = answerFieldIssues(question, [error])[0]?.targets[0];
				if (first) return `${base}.${first}`;
			}
			if (question && error.message === QUIZ_STUDIO_MESSAGES.blankExplanation) {
				const orphan = answers.findIndex((a) =>
					hasOrphanExplanation(question.questionType, a.text, a.explanation),
				);
				if (orphan >= 0) return `${base}.answers.${orphan}.text`;
			}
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
	// The server may also report an empty left side under its generic answer rule.
	const incompletePairs = new Set(merged.filter((e) => e.message === missingPair).map((e) => e.questionIndex));
	return merged.filter((e) => e.message !== missingAnswer || !incompletePairs.has(e.questionIndex));
}
