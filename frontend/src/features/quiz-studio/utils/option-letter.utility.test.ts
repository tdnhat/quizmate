import { expect, it } from 'vitest';
import { optionLetter } from './option-letter.utility';

it('labels positions beyond Z without imposing a new answer limit', () => {
	expect([0, 1, 25, 26, 27, 51, 52, 701, 702].map(optionLetter))
		.toEqual(['A', 'B', 'Z', 'AA', 'AB', 'AZ', 'BA', 'ZZ', 'AAA']);
});
