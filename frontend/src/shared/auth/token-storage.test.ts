import { beforeEach, describe, expect, it } from 'vitest';
import {
	clearAccessToken,
	getAccessToken,
	setAccessToken,
	PRACTICE_DRAFT_KEY,
	subscribeToOtherSessions,
} from './token-storage';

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

	it('clears tab-specific practice on a remote account change without deleting the new token', () => {
		let resets = 0;
		const unsubscribe = subscribeToOtherSessions(() => resets++);
		const changed = (key: string | null) =>
			window.dispatchEvent(new StorageEvent('storage', { key, storageArea: localStorage }));
		try {
			sessionStorage.setItem(PRACTICE_DRAFT_KEY, 'old');
			setAccessToken('new');
			changed('theme');
			expect(resets).toBe(0);
			changed('token');
			expect(getAccessToken()).toBe('new');
			expect(sessionStorage.getItem(PRACTICE_DRAFT_KEY)).toBeNull();
			changed(null);
			expect(resets).toBe(2);
		} finally {
			unsubscribe();
		}
		changed('token');
		expect(resets).toBe(2);
	});
});
