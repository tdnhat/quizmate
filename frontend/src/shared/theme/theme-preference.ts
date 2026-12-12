import { useSyncExternalStore } from 'react';

export type ThemePreference = 'system' | 'light' | 'dark';

/** Keep in sync with the pre-paint script in `index.html`. */
export const THEME_PREFERENCE_KEY = 'quizmate-theme';

const listeners = new Set<() => void>();

function isThemePreference(value: unknown): value is ThemePreference {
	return value === 'system' || value === 'light' || value === 'dark';
}

export function readThemePreference(): ThemePreference {
	try {
		const saved = window.localStorage.getItem(THEME_PREFERENCE_KEY);
		return isThemePreference(saved) ? saved : 'system';
	} catch {
		// Storage can be blocked (private mode, sandboxed iframes); follow the OS instead.
		return 'system';
	}
}

export function setThemePreference(preference: ThemePreference) {
	try {
		if (preference === 'system') {
			window.localStorage.removeItem(THEME_PREFERENCE_KEY);
		} else {
			window.localStorage.setItem(THEME_PREFERENCE_KEY, preference);
		}
	} catch {
		// Storage can be blocked; the choice still applies for this page load.
	}
	cachedPreference = preference;
	listeners.forEach((listener) => listener());
}

let cachedPreference: ThemePreference | null = null;

function getSnapshot(): ThemePreference {
	cachedPreference ??= readThemePreference();
	return cachedPreference;
}

function subscribe(listener: () => void) {
	listeners.add(listener);
	const handleStorage = (event: StorageEvent) => {
		if (event.key !== THEME_PREFERENCE_KEY && event.key !== null) return;
		cachedPreference = readThemePreference();
		listener();
	};
	window.addEventListener('storage', handleStorage);
	return () => {
		listeners.delete(listener);
		window.removeEventListener('storage', handleStorage);
	};
}

/** The saved Light / Dark / System choice, shared across components and tabs. */
export function useThemePreference(): [ThemePreference, (preference: ThemePreference) => void] {
	const preference = useSyncExternalStore(subscribe, getSnapshot, () => 'system' as const);
	return [preference, setThemePreference];
}
