import { describe, it, expect } from 'vitest';
import { emptyRule, overlaps, validCount } from './rules';
describe('matrix constraints', () => {
	it('recognizes wildcard overlap without treating enum zero as a wildcard', () => {
		const first = { ...emptyRule(), questionType: 0 };
		expect(overlaps([first, emptyRule()])).toBe(true);
		expect(overlaps([first, { ...first, questionType: 1 }])).toBe(false);
		expect(
			overlaps([
				{ ...first, topicId: 3 },
				{ ...first, topicId: 4 },
			]),
		).toBe(false);
	});
	it('allows only whole counts in the inclusive range', () => {
		expect([0, 1, 1.5, 100, 101, NaN].map(validCount)).toEqual([
			false,
			true,
			false,
			true,
			false,
			false,
		]);
	});
});
