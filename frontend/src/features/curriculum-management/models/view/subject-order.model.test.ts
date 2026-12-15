import { expect, it } from 'vitest';
import { moveSubject } from './subject-order.model';

it('swaps adjacent subjects across gaps without touching other ranks', () => {
	const rows = [0, 5, 30].map((displayOrder, id) => ({ id, displayOrder }));
	expect(moveSubject(rows, 2, -1)).toEqual([
		{ subjectId: 2, displayOrder: 5 },
		{ subjectId: 1, displayOrder: 30 },
	]);
	expect(moveSubject(rows, 0, -1)).toEqual([]);
	expect(moveSubject(rows, 2, 1)).toEqual([]);
	expect(moveSubject(rows, 9, 1)).toEqual([]);
});

it('breaks duplicate ranks while retaining the relative order of other rows', () => {
	const rows = [1, 2, 3].map((id) => ({ id, displayOrder: 0 }));
	expect(moveSubject(rows, 1, 1)).toEqual([
		{ subjectId: 1, displayOrder: 1 },
		{ subjectId: 3, displayOrder: 2 },
	]);
});
