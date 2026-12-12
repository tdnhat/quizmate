import { describe, expect, it } from 'vitest';
import { hasCustomAvatar } from './avatar.utility';

describe('hasCustomAvatar', () => {
	it('is false without an avatar', () => {
		expect(hasCustomAvatar('')).toBe(false);
		expect(hasCustomAvatar(null)).toBe(false);
	});

	it('is false for the generated default avatar', () => {
		expect(hasCustomAvatar('https://ui-avatars.com/api/?name=alice')).toBe(false);
	});

	it('is true for an uploaded picture', () => {
		expect(hasCustomAvatar('https://cdn.example.com/avatars/1.png')).toBe(true);
	});
});
