import { describe, expect, it } from 'vitest';
import { EMPTY, fitsTwoUp, nextSpace, placeTile, removeTile, splitBlanks } from './board-draft';

describe('board drafts', () => {
	it('keeps each tile in one space and replaces a chosen space', () => {
		expect(placeTile([EMPTY, EMPTY], 3, 0)).toEqual([3, EMPTY]);
		expect(placeTile([3, EMPTY], 3, 1)).toEqual([EMPTY, 3]);
		expect(placeTile([3, 4], 5, 0)).toEqual([5, 4]);
		expect(placeTile([3, 4], 5, 2)).toEqual([3, 4]);
		expect(removeTile([3, 4], 3)).toEqual([EMPTY, 4]);
	});

	it('fills the chosen space, else the first empty one', () => {
		expect(nextSpace([3, EMPTY, EMPTY])).toBe(1);
		expect(nextSpace([3, EMPTY], 0)).toBe(0);
		expect(nextSpace([3, 4])).toBe(-1);
	});

	it('uses ___ markers only when they match the spaces', () => {
		expect(splitBlanks('The capital is ___.', 1)).toEqual(['The capital is ', '.']);
		expect(splitBlanks('Which is prime?', 1)).toBeUndefined();
		expect(splitBlanks('___ and ___', 1)).toBeUndefined();
	});

	it('puts choices two to a row only when every one is short', () => {
		const short = [{ text: 'Hà Nội' }, { text: 'Tokyo' }];
		expect(fitsTwoUp(short, 12)).toBe(true);
		expect(fitsTwoUp([...short, { text: 'Thành phố Hồ Chí Minh' }], 12)).toBe(false);
	});
});
