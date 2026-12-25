import { describe, expect, it } from 'vitest';
import {
	formatDuration,
	formatJoinCode,
	formatLocalDate,
	formatPercent,
	formatWeeklyDigestSchedule,
} from './format';

describe('format helpers', () => {
	it('formats UTC Monday 01:00 as local Vietnam time 08:00 sáng Thứ 2', () => {
		const result = formatWeeklyDigestSchedule('2026-01-05T01:00:00Z');
		expect(result).toBe('08:00 sáng Thứ 2');
		expect(result).not.toContain('UTC');
	});

	it('normalizes join codes to uppercase trimmed form', () => {
		expect(formatJoinCode(' ab12cd ')).toBe('AB12CD');
	});

	it('formats dates in Asia/Ho_Chi_Minh timezone', () => {
		expect(formatLocalDate('2026-12-24T23:30:00Z')).toBe('25/12/2026');
	});

	it('formats durations and percentages safely', () => {
		expect(formatDuration(125)).toBe('02:05');
		expect(formatDuration(3661)).toBe('01:01:01');
		expect(formatDuration(-5)).toBe('00:00');
		expect(formatPercent(84.6, 1)).toBe('84.6%');
	});
});
