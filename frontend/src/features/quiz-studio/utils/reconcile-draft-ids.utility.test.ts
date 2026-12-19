import { describe, expect, it } from 'vitest';
import { createEmptyAnswer, createEmptyQuestion } from '../mappers/quiz-studio-form.mapper';
import { draftIdPatches, reconcileDraftIds } from './reconcile-draft-ids.utility';

describe('draft identity during autosave', () => {
	it('rejects swapped question and answer IDs even when counts and uniqueness are valid', () => {
		const first = { ...createEmptyQuestion(), id: 1 };
		const second = { ...createEmptyQuestion(), id: 2 };
		first.answers[0].id = 11;
		first.answers[1].id = 12;
		const saved = [{ id: 1, answerIds: [11, 12] }, { id: 2, answerIds: [21, 22] }];
		const indices = [[0, 1], [0, 1]];
		expect(reconcileDraftIds([first, second], indices, [...saved].reverse())).toBeNull();
		expect(reconcileDraftIds([first], [[0, 1]], [{ id: 1, answerIds: [12, 11] }])).toBeNull();
		expect(reconcileDraftIds([first, second], indices, saved)).not.toBeNull();
	});

	it('patches moved questions and surviving answers, skipping deleted and replaced rows with identical text', () => {
		const a = createEmptyQuestion();
		const b = createEmptyQuestion();
		const updated = reconcileDraftIds([a, b], [[0, 1], [0, 1]], [
			{ id: 1, answerIds: [11, 12] }, { id: 2, answerIds: [21, 22] },
		])!;
		const current = [
			{ ...b, answers: [createEmptyAnswer(), createEmptyAnswer()] },
			createEmptyQuestion(),
			{ ...a, answers: [{ ...a.answers[1], text: 'edited' }, createEmptyAnswer()] },
		];
		const before = structuredClone(current);
		expect(draftIdPatches(current, updated)).toEqual([
			{ path: 'questions.0.id', id: 2 },
			{ path: 'questions.2.id', id: 1 },
			{ path: 'questions.2.answers.0.id', id: 12 },
		]);
		expect(current).toEqual(before);
		expect(draftIdPatches([], updated)).toEqual([]);
	});

	it('clears an omitted ID on the right row even if refilled and reordered before the response', () => {
		const q = { ...createEmptyQuestion('FillInTheBlank'), id: 1 };
		q.answers = [createEmptyAnswer({ id: 11 }), createEmptyAnswer({ text: 'kept', id: 12, isCorrect: true })];
		const saved = reconcileDraftIds([q], [[1]], [{ id: 1, answerIds: [12] }])!;
		const current = { ...q, answers: [q.answers[1], { ...q.answers[0], text: 'refilled' }] };
		expect(draftIdPatches([current], saved)).toEqual([{ path: 'questions.0.answers.1.id', id: null }]);
		expect(current.answers[1].isCorrect).toBe(false);
	});

	it('rejects ambiguous local keys before applying any patches', () => {
		const q = createEmptyQuestion();
		const saved = reconcileDraftIds([q], [[0, 1]], [{ id: 1, answerIds: [11, 12] }])!;
		expect(draftIdPatches([q, q], saved)).toBeNull();
		expect(draftIdPatches([{ ...q, answers: [q.answers[0], q.answers[0]] }], saved)).toBeNull();
	});
});
