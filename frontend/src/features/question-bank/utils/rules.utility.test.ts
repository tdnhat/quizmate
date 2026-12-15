import { describe, it, expect } from 'vitest';
import { emptyRule, overlaps, validCount, previewFilters } from './rules.utility';
describe('matrix constraints', () => {
	it('previews the selected scope and exact criteria independently of the requested count', () => {
		expect(
			previewFilters({ ...emptyRule(), questionType: 0, topicId: 4, count: 17 }, 'public', 7),
		).toEqual({
			scope: 'public',
			page: 1,
			subjectId: 7,
			topicId: 4,
			questionType: 0,
			cognitiveLevel: undefined,
		});
	});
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
