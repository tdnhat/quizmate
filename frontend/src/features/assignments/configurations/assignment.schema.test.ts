import { describe, expect, it } from 'vitest';
import { availability, defaults, schema, toInput } from './assignment.schema';
import { ASSIGNMENT_MESSAGES as M } from './messages.const';
describe('assignment contract', () => {
	const base = { ...defaults(), title: 'Lesson' };
	it('clears inactive targets and serializes local times as UTC', () => {
		const startAt = '2026-12-15T08:15:00';
		const input = toInput({ ...base, startAt, targetGroupId: 3, targetStudentIds: [1] });
		expect(input).toMatchObject({
			targetGroupId: null,
			targetStudentIds: [],
			startAt: new Date(startAt).toISOString(),
			maxAttempts: null,
		});
		expect(input).not.toHaveProperty('quizId');
	});
	it('requires a valid target, time range and positive integer limit', () => {
		for (const patch of [
			{ targetType: 'Group' },
			{ targetType: 'SelectedStudents' },
			{ maxAttempts: '0' },
			{ maxAttempts: '1.2' },
			{ startAt: '2026-12-14T09:00', dueAt: '2026-12-14T09:00' },
		]) {
			expect(schema.safeParse({ ...base, ...patch }).success).toBe(false);
		}
	});
	it('blocks released exams at the exact deadline and allows other late attempts', () => {
		const exam = {
			status: 'Published',
			mode: 'Exam',
			myAttemptCount: 1,
			maxAttempts: 2,
			startAt: null,
			dueAt: '2026-12-15T00:00:00Z',
			showCorrectAnswersAfterDue: true,
		} as const;
		const now = Date.parse(exam.dueAt);
		expect(availability(exam, now)).toBe(M.released);
		expect(availability({ ...exam, showCorrectAnswersAfterDue: false }, now)).toBe(M.late);
		expect(availability({ ...exam, mode: 'Practice' }, now)).toBe(M.late);
		expect(availability({ ...exam, myAttemptCount: 2 }, now - 1)).toBe(M.limit);
	});
});
