import { beforeEach, describe, expect, it } from 'vitest';
import { clearAccessToken, getAccessToken, setAccessToken } from './token-storage';

describe('token-storage', () => {
	beforeEach(() => {
		localStorage.clear();
	});

	it('stores and reads plain string tokens', () => {
		setAccessToken('abc.def.ghi');
		expect(localStorage.getItem('token')).toBe('abc.def.ghi');
		expect(getAccessToken()).toBe('abc.def.ghi');
	});

	it('migrates legacy JSON-stringified tokens in place', () => {
		localStorage.setItem('token', JSON.stringify('legacy.jwt.token'));
		expect(getAccessToken()).toBe('legacy.jwt.token');
		expect(localStorage.getItem('token')).toBe('legacy.jwt.token');
	});

	it('clears the token', () => {
		setAccessToken('abc');
		clearAccessToken();
		expect(getAccessToken()).toBeNull();
	});
});
