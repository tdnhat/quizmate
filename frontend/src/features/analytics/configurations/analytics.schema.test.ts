import { describe, it, expect } from 'vitest';
import { practiceSchema, remedialSchema, toRemedial } from './analytics.schema';
describe('practice limits', () => {
	const base = { title: '', mode: '0', questionCount: '10', masteryThreshold: '60', dueAt: '' };
	it('validates both count fields', () => {
		for (const questionCount of ['0', '1', '30', '31', '1.5', '']) {
			const valid = ['1', '30'].includes(questionCount);
			expect(
				practiceSchema.safeParse({ questionCount, prioritizeMistakes: true }).success,
			).toBe(valid);
			expect(remedialSchema.safeParse({ ...base, questionCount }).success).toBe(valid);
		}
	});
	it('accepts inclusive thresholds and converts a local exam deadline to UTC', () => {
		for (const masteryThreshold of ['0', '59.5', '100'])
			expect(remedialSchema.safeParse({ ...base, masteryThreshold }).success).toBe(true);
		for (const masteryThreshold of ['-1', '', '100.1'])
			expect(remedialSchema.safeParse({ ...base, masteryThreshold }).success).toBe(false);
		const dueAt = '2026-12-20T09:00';
		expect(toRemedial(7, remedialSchema.parse({ ...base, dueAt, mode: '1' }))).toEqual({
			topicId: 7,
			mode: 1,
			questionCount: 10,
			masteryThreshold: 60,
			title: null,
			dueAt: new Date(dueAt).toISOString(),
		});
	});
});
