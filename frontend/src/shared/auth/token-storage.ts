const TOKEN_STORAGE_KEY = 'token';
export const PRACTICE_DRAFT_KEY = 'quizmate:solo-draft:v2';

export function getAccessToken(): string | null {
	try {
		const raw = window.localStorage.getItem(TOKEN_STORAGE_KEY);
		if (!raw) return null;

		if (raw.startsWith('"') && raw.endsWith('"')) {
			const parsed: unknown = JSON.parse(raw);
			if (typeof parsed === 'string' && parsed.length > 0) {
				window.localStorage.setItem(TOKEN_STORAGE_KEY, parsed);
				return parsed;
			}
			window.localStorage.removeItem(TOKEN_STORAGE_KEY);
			return null;
		}
		return raw;
	} catch {
		return null;
	}
}

export function setAccessToken(token: string): void {
	try {
		window.localStorage.setItem(TOKEN_STORAGE_KEY, token);
	} catch {
		// Ignore storage quota errors
	}
}

function clearPracticeDraft(): void {
	try {
		window.sessionStorage.removeItem(PRACTICE_DRAFT_KEY);
	} catch {
		// Ignore session storage errors
	}
}

export function clearAccessToken(): void {
	clearPracticeDraft();
	try {
		window.localStorage.removeItem(TOKEN_STORAGE_KEY);
	} catch {
		// Ignore storage errors
	}
}

export function subscribeToOtherSessions(reset: () => void): () => void {
	function onStorage(event: StorageEvent) {
		if (event.storageArea !== window.localStorage) return;
		if (event.key !== TOKEN_STORAGE_KEY && event.key !== null) return;
		clearPracticeDraft();
		reset();
	}
	window.addEventListener('storage', onStorage);
	return () => window.removeEventListener('storage', onStorage);
}
