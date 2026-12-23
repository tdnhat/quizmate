import { useSyncExternalStore } from 'react';
import { isArcadePracticeEnabled } from '@/config/feature-flags';

const listeners = new Set<() => void>();
const temporary = new Map<string, boolean>();

function subscribe(listener: () => void) {
	listeners.add(listener);
	window.addEventListener('storage', listener);
	return () => {
		listeners.delete(listener);
		window.removeEventListener('storage', listener);
	};
}

function read(key: string) {
	// A local preview preference cannot enable or suppress a production release.
	if (!import.meta.env.DEV) return isArcadePracticeEnabled();
	const fallback = temporary.get(key);
	if (fallback !== undefined) return fallback;
	try {
		const value = window.localStorage.getItem(key);
		if (value === 'true' || value === 'false') return value === 'true';
	} catch {
		// Follow the build default until the user makes a choice in this tab.
	}
	return isArcadePracticeEnabled();
}

export function useDevelopmentMode(userId?: number) {
	const key = userId == null ? null : 'quizmate.development-mode.' + userId;
	const enabled = useSyncExternalStore(
		subscribe,
		() => key !== null && read(key),
		() => false,
	);

	function setEnabled(value: boolean) {
		if (!import.meta.env.DEV || key === null) return;
		try {
			window.localStorage.setItem(key, String(value));
			temporary.delete(key);
		} catch {
			temporary.set(key, value);
		}
		listeners.forEach((listener) => listener());
	}
	return [enabled, setEnabled] as const;
}
