import type { StudioQuestionValues } from '../configurations/quiz-studio.schema';
import { createEmptyAnswer, defaultAnswersFor } from '../mappers/quiz-studio-form.mapper';

type Type = StudioQuestionValues['questionType'];
const isChoice = (type: Type) =>
	type === 'SingleChoice' || type === 'MultipleChoice' || type === 'TrueFalse';

function replacesAnswers(from: Type, next: Type) {
	return next === 'TrueFalse' || (from === 'TrueFalse' && next === 'FillInTheBlank');
}

export function planTypeChange(question: StudioQuestionValues, next: Type) {
	const { answers, questionType: from } = question;
	const correct = answers.flatMap((answer, i) => answer.isCorrect ? [i] : []);
	const hasData = answers.some((a) =>
		a.id != null || a.text.trim() || a.explanation.trim() || a.matchText.trim(),
	);
	const reset = replacesAnswers(from, next);
	const choose = !reset && isChoice(from) && next === 'SingleChoice' && correct.length > 1;
	const losses: ('replace' | 'links' | 'order' | 'accepted' | 'flags' | 'toMatching' | 'toOrdering' | 'toChoice' | 'choose')[] = [];
	if (reset && (hasData || (isChoice(from) && correct.length))) losses.push('replace');
	if (answers.some((a) => a.matchText.trim()) && next !== 'Matching') losses.push('links');
	if (from === 'Ordering' && hasData) losses.push('order');
	if (!reset && next === 'FillInTheBlank' && hasData) losses.push('accepted');
	if (!reset && isChoice(from) && correct.length && next !== 'FillInTheBlank' && !isChoice(next)) {
		losses.push('flags');
	}
	if (!reset && from === 'FillInTheBlank' && hasData) {
		if (next === 'Matching') losses.push('toMatching');
		else if (next === 'Ordering') losses.push('toOrdering');
		else if (isChoice(next)) losses.push('toChoice');
	}
	if (choose) losses.push('choose');

	return {
		next,
		losses,
		choices: choose ? correct.map((i) => ({ id: i, label: (i + 1) + '. ' + answers[i].text })) : [],
	};
}

/** Called only after confirming any losses against the current question. */
export function convertedAnswers(question: StudioQuestionValues, next: Type, keep?: number) {
	const { answers, questionType: from } = question;
	if (!answers.length || replacesAnswers(from, next)) return defaultAnswersFor(next);

	const requireChoice = next === 'SingleChoice' && isChoice(from) &&
		answers.filter((a) => a.isCorrect).length > 1;
	if (requireChoice && (keep === undefined || !answers[keep]?.isCorrect)) {
		throw new Error('A previously correct answer must be selected.');
	}
	const rows = answers.map((answer, index) => ({
		...answer,
		matchText: next === 'Matching' ? answer.matchText : '',
		isCorrect: next === 'FillInTheBlank' ||
			(isChoice(from) && isChoice(next) && answer.isCorrect &&
				(next !== 'SingleChoice' || keep === undefined || keep === index)),
	}));
	if (next !== 'FillInTheBlank' && rows.length < 2) rows.push(createEmptyAnswer());
	return rows;
}
