import type { TakeQuizResponse } from '../models/response/quiz.response';
import type { AnswerableQuestion, AnswerValue } from '../models/view/answer-input.model';
import { isAnswered } from './answer-input.utility';

function distinct(labels: string[]) {
	const keys = labels.map((label) => label?.trim().normalize().toLowerCase());
	return keys.every(Boolean) && new Set(keys).size === keys.length;
}

function validIds(items: { id: number }[]) {
	return (
		items.every(({ id }) => Number.isSafeInteger(id) && id > 0) &&
		new Set(items.map(({ id }) => id)).size === items.length
	);
}

export function validSoloSource(quiz: TakeQuizResponse) {
	return (
		validIds(quiz.questions) &&
		quiz.questions.every((question) => {
			if (question.questionType === 'FillInTheBlank') return true;
			return (
				question.answers.length > 0 &&
				validIds(question.answers) &&
				question.answers.every((answer) => answer.text?.trim()) &&
				(question.questionType !== 'Matching' ||
					(question.matchOptions?.length === question.answers.length &&
						question.matchOptions.every((target) => target?.trim())))
			);
		})
	);
}

export const games = ['connect', 'timeline', 'runner'] as const;
export type Game = (typeof games)[number];
export type Mode = Game | 'mixed' | 'classic';
export type Round = Game | 'classic';

const eligibility: Record<Game, (question: AnswerableQuestion) => boolean> = {
	connect: ({ questionType, answers, matchOptions }) =>
		questionType === 'Matching' &&
		answers.length <= 6 &&
		answers.length === matchOptions.length &&
		distinct(matchOptions),
	timeline: ({ questionType, answers }) => questionType === 'Ordering' && answers.length <= 8,
	runner: ({ questionType, answers }) =>
		(questionType === 'SingleChoice' || questionType === 'TrueFalse') &&
		answers.length <= 3 &&
		answers.every(({ text }) => !/<[^>]+>|!\[.*\]\(/.test(text)),
};

function resolveGame(question: AnswerableQuestion): Round {
	const { answers } = question;
	if (answers.length < 2 || !validIds(answers) || !distinct(answers.map(({ text }) => text)))
		return 'classic';
	return games.find((game) => eligibility[game](question)) ?? 'classic';
}

export function arcadeOptions(questions: AnswerableQuestion[]) {
	if (!validIds(questions)) return [];
	const mixed = questions.map(resolveGame);
	const available = games.filter((game) => mixed.includes(game));
	if (!available.length) return [];
	const modes: Mode[] = ['classic'];
	if (available.length > 1) modes.push('mixed');
	return modes.concat(available).map((mode) => {
		const rounds = mixed.map(
			(game): Round => (mode === 'mixed' || mode === game ? game : 'classic'),
		);
		return { mode, rounds, coverage: rounds.filter((game) => game !== 'classic').length };
	});
}

export function linkPair(matches: Record<number, string>, id: number, target: string) {
	const next = { ...matches };
	for (const key of Object.keys(next)) {
		if (next[Number(key)] === target) delete next[Number(key)];
	}
	if (matches[id] !== target) next[id] = target;
	return next;
}

export function completeAnswer(question: AnswerableQuestion, value?: AnswerValue) {
	if (!value || !isAnswered(question, value)) return false;
	const ids = question.answers.map(({ id }) => id);
	if (value.kind === 'matching') {
		const targets = ids.map((id) => value.matches[id]);
		return (
			targets.every((target) => !!target && question.matchOptions.includes(target)) &&
			(!distinct(question.matchOptions) || new Set(targets).size === ids.length)
		);
	}
	if (value.kind === 'ordering' || value.kind === 'choice') {
		return (
			new Set(value.answerIds).size === value.answerIds.length &&
			value.answerIds.every((id) => ids.includes(id))
		);
	}
	return true;
}
