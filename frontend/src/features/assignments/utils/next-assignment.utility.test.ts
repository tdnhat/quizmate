import { assignmentGroups } from './assignment-groups.utility';
import { describe, expect, it } from 'vitest';
import type { Assignment } from '../models/response/assignment.response';
import { nextAssignment } from './next-assignment.utility';

describe('Home assignment priority', () => {
	const now = Date.parse('2026-12-13T08:00:00Z');
	const item = {
		id: 1,
		status: 'Published',
		dueAt: '2026-12-15T08:00:00Z',
		startAt: null,
		mode: 'Practice',
		myAttemptCount: 0,
		maxAttempts: null,
		canManage: false,
	} as Assignment;
	it('groups each personal assignment once and sorts upcoming deadlines first', () => {
		const input = [
			item,
			{ ...item, id: 2, myAttemptCount: 1 },
			{ ...item, id: 3, dueAt: null },
			{ ...item, id: 4, dueAt: '2026-12-14T08:00:00Z' },
			{ ...item, id: 5, dueAt: new Date(now).toISOString() },
		];
		expect(assignmentGroups(input, now).map((g) => g.items.map((a) => a.id))).toEqual([
			[4, 1],
			[3],
			[2],
			[5],
		]);
		expect(input[0]).toBe(item);
	});
	it('prefers the closest future deadline over an undated or newer item', () => {
		const sooner = { ...item, id: 2, dueAt: '2026-12-14T08:00:00Z' };
		expect(nextAssignment([item, { ...item, id: 3, dueAt: null }, sooner], now)).toBe(sooner);
	});
	it('ignores closed, submitted, scheduled, overdue and managed work', () => {
		expect(
			nextAssignment(
				[
					{ ...item, status: 'Closed' },
					{ ...item, myAttemptCount: 1 },
					{ ...item, startAt: item.dueAt },
					{ ...item, dueAt: new Date(now).toISOString() },
					{ ...item, canManage: true },
				],
				now,
			),
		).toBeUndefined();
	});
});
