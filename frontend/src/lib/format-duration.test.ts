import { expect, it } from 'vitest';
import { formatDuration } from './format';

it.each([
	[0, '0:00'],
	[3599, '59:59'],
	[3600, '1:00:00'],
	[3723.5, '1:02:03'],
	[NaN, '—'],
] as const)('formats %s seconds as %s', (seconds, expected) => {
	expect(formatDuration(seconds)).toBe(expected);
});
