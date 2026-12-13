import { describe, it, expect } from 'vitest';
import { questionRate } from './question-rate.utility';
describe('question report', () => {
	it('includes skips and applies the threshold before rounding', () => {
		expect(questionRate({ correctCount: 7, incorrectCount: 3, unansweredCount: 10 })).toEqual({
			total: 20,
			rate: 35,
			needsReview: false,
		});
		expect(
			questionRate({ correctCount: 349, incorrectCount: 651, unansweredCount: 0 })
				.needsReview,
		).toBe(true);
	});
	it('distinguishes no participants from all unanswered', () => {
		expect(questionRate({ correctCount: 0, incorrectCount: 0, unansweredCount: 0 })).toEqual({
			total: 0,
			rate: null,
			needsReview: false,
		});
		expect(
			questionRate({ correctCount: 0, incorrectCount: 0, unansweredCount: 2 }).needsReview,
		).toBe(true);
	});
});
