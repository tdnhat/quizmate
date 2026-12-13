import { describe, it, expect } from 'vitest';
import { actionSchema, completionSchema, readTopics, upgradeToken } from './family.schema';
import { familyKeys } from '../hooks/family.keys';

describe('family account boundaries', () => {
	it('accepts current and previous email links and rejects a missing token', () => {
		expect(upgradeToken('#token=first', '?token=old')).toBe('first');
		expect(upgradeToken('', '?token=old')).toBe('old');
		expect(upgradeToken('', '')).toBe('');
	});
	it('requires matching passwords and normalizes only the invite code', () => {
		expect(
			completionSchema.safeParse({ newPassword: 'abcdefgh', confirm: 'abcdefgH' }).success,
		).toBe(false);
		expect(
			actionSchema.parse({ kind: 'accept', inviteCode: ' abcd1234 ', email: 'unused' }),
		).toEqual({ kind: 'accept', inviteCode: 'ABCD1234' });
	});
	it('does not mix siblings, accounts or inbox filters', () => {
		const f = { unreadOnly: true, page: 1, studentId: 7 };
		expect(familyKeys.dashboard(1, 7)).not.toEqual(familyKeys.dashboard(2, 7));
		expect(familyKeys.dashboard(1, 7)).not.toEqual(familyKeys.dashboard(1, 8));
		expect(familyKeys.digests(1, f)).not.toEqual(
			familyKeys.digests(1, { ...f, unreadOnly: false }),
		);
	});
	it('keeps report totals usable with malformed summaries', () => {
		expect(readTopics('{')).toBeNull();
		expect(readTopics('{"weakTopics":[]}')).toEqual([]);
	});
});
