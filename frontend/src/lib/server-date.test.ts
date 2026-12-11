import { describe, expect, it } from 'vitest';
import { parseServerDate } from './server-date';

describe('parseServerDate', () => {
	it('treats offset-less ISO timestamps as UTC', () => {
		const date = parseServerDate('2026-12-10T10:30:00');
		expect(date?.toISOString()).toBe('2026-12-10T10:30:00.000Z');
	});

	it('preserves explicit timezone offsets', () => {
		const date = parseServerDate('2026-12-10T17:30:00+07:00');
		expect(date?.toISOString()).toBe('2026-12-10T10:30:00.000Z');
	});

	it('returns null for empty or invalid values', () => {
		expect(parseServerDate(null)).toBeNull();
		expect(parseServerDate(undefined)).toBeNull();
		expect(parseServerDate('')).toBeNull();
		expect(parseServerDate('not-a-date')).toBeNull();
	});
});
