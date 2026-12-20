import { describe, expect, it } from 'vitest';
import { createEmptyAnswer, createEmptyQuestion } from '../mappers/quiz-studio-form.mapper';
import { convertedAnswers, planTypeChange } from './question-type-transition.utility';

const types = [
	'SingleChoice', 'MultipleChoice', 'TrueFalse', 'FillInTheBlank', 'Matching', 'Ordering',
] as const;

describe('question type changes', () => {
	for (const from of types) {
		for (const next of types) {
			if (from === next) continue;
			it(`plans ${from} to ${next} without mutating the source`, () => {
				const q = createEmptyQuestion(from);
				q.answers = [1, 2].map((id) => createEmptyAnswer({
					id, text: 'A' + id, explanation: 'note ' + id,
					matchText: from === 'Matching' ? 'B' + id : '',
					isCorrect: from !== 'Matching' && from !== 'Ordering' &&
						(id === 1 || from === 'MultipleChoice' || from === 'FillInTheBlank'),
				}));
				const before = JSON.stringify(q);
				const plan = planTypeChange(q, next);
				const rows = convertedAnswers(q, next, plan.choices[0]?.id);
				expect(JSON.stringify(q)).toBe(before);
				if (next === 'TrueFalse' || (from === 'TrueFalse' && next === 'FillInTheBlank')) {
					expect(plan.losses).toContain('replace');
					expect(rows.every((a) => a.id === null && !a.explanation)).toBe(true);
					expect(rows.map((a) => a.text)).toEqual(next === 'TrueFalse' ? ['True', 'False'] : ['']);
				} else {
					expect(rows.map((a) => [a.id, a.text, a.explanation]))
						.toEqual(q.answers.map((a) => [a.id, a.text, a.explanation]));
				}
				if (from === 'Matching') expect(plan.losses).toContain('links');
				if (from === 'Ordering') expect(plan.losses).toContain('order');
				if (from === 'SingleChoice' && next === 'MultipleChoice') {
					expect(plan.losses).toEqual([]);
					expect(rows).toEqual(q.answers);
				}
				if (next === 'FillInTheBlank') expect(rows.every((a) => a.isCorrect)).toBe(true);
			});
		}
	}

	it('lets the author keep the second correct answer explicitly', () => {
		const q = createEmptyQuestion('MultipleChoice');
		q.answers.forEach((a) => { a.isCorrect = true; });
		const plan = planTypeChange(q, 'SingleChoice');
		expect(plan.choices.map((choice) => choice.id)).toEqual([0, 1]);
		expect(() => convertedAnswers(q, 'SingleChoice')).toThrow();
		expect(convertedAnswers(q, 'SingleChoice', 1).map((a) => a.isCorrect)).toEqual([false, true]);
	});

	it('adds a spare row without promoting an accepted fill-in into a choice key', () => {
		const q = createEmptyQuestion('FillInTheBlank');
		q.answers[0].text = 'Hanoi';
		expect(planTypeChange(q, 'SingleChoice').losses).toEqual(['toChoice']);
		expect(convertedAnswers(q, 'SingleChoice').map((a) => a.isCorrect)).toEqual([false, false]);
	});

	it('explains how fill-in answers convert to matching and ordering instead of warning about cleared flags', () => {
		const q = createEmptyQuestion('FillInTheBlank');
		q.answers[0].text = 'Hanoi';
		expect(planTypeChange(q, 'Matching').losses).toEqual(['toMatching']);
		expect(planTypeChange(q, 'Ordering').losses).toEqual(['toOrdering']);

		const choice = createEmptyQuestion('SingleChoice');
		choice.answers[0].isCorrect = true;
		expect(planTypeChange(choice, 'Matching').losses).toEqual(['flags']);
	});
});
