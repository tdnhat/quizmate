export interface GuestSessionData {
	sessionId: number;
	joinCode: string;
	guestId: string;
	displayName: string;
	token: string;
	expiresAt: string;
}

const storageKey = (sessionId: number) => `quizmate:guest-session:${sessionId}`;

export function saveGuestSession(data: GuestSessionData): void {
	try {
		window.sessionStorage.setItem(storageKey(data.sessionId), JSON.stringify(data));
	} catch (error) {
		console.error('Failed to save guest session:', error);
	}
}

export function getGuestSession(sessionId: number): GuestSessionData | null {
	try {
		const raw = window.sessionStorage.getItem(storageKey(sessionId));
		if (!raw) return null;

		const parsed = JSON.parse(raw) as GuestSessionData;
		if (!parsed.token || !parsed.expiresAt || Date.parse(parsed.expiresAt) <= Date.now()) {
			window.sessionStorage.removeItem(storageKey(sessionId));
			return null;
		}
		return parsed;
	} catch {
		window.sessionStorage.removeItem(storageKey(sessionId));
		return null;
	}
}

export function clearGuestSession(sessionId: number): void {
	try {
		window.sessionStorage.removeItem(storageKey(sessionId));
	} catch {
		// Ignore storage errors
	}
}
