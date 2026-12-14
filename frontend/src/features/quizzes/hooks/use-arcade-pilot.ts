import { useSyncExternalStore } from 'react';

function subscribe(refresh: () => void) {
	window.addEventListener('storage', refresh);
	window.addEventListener('focus', refresh);
	return () => {
		window.removeEventListener('storage', refresh);
		window.removeEventListener('focus', refresh);
	};
}

function enabled() {
	try {
		return (
			import.meta.env.VITE_ARCADE_PILOT === 'true' &&
			localStorage.getItem('quizmate.arcade.disabled') !== 'true'
		);
	} catch {
		return false;
	}
}

export function useArcadePilot() {
	return useSyncExternalStore(subscribe, enabled);
}
