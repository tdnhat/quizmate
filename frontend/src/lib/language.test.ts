import { describe, expect, it } from 'vitest';
import { resolveLanguage } from './language';

describe('language preference', () => {
	it('keeps explicit choices and defaults to Vietnamese', () => {
		expect(resolveLanguage('en')).toBe('en');
		expect(resolveLanguage('vi')).toBe('vi');
		expect(resolveLanguage(null)).toBe('vi');
		expect(resolveLanguage('invalid')).toBe('vi');
	});
});
