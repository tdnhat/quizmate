import { describe, expect, it } from 'vitest';
import { resolveLanguage } from './language';

describe('language preference', () => {
	it('respects explicit choices over the browser locale', () => {
		expect(resolveLanguage('en', 'vi-VN')).toBe('en');
		expect(resolveLanguage('vi', 'en-US')).toBe('vi');
	});

	it('uses Vietnamese for Vietnamese browsers and English otherwise', () => {
		expect(resolveLanguage(null, 'vi')).toBe('vi');
		expect(resolveLanguage('invalid', 'vi-VN')).toBe('vi');
		expect(resolveLanguage(null, 'fr')).toBe('en');
	});
});
