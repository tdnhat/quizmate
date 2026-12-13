import { describe, expect, it } from 'vitest';
import type { Assignment } from '../models/assignments';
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
