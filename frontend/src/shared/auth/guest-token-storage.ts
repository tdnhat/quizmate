interface GuestSessionEntry {
	token: string;
	participantId?: number;
	displayName?: string;
}

function keyFor(sessionId: number): string {
	return `quizmate:guest-session:${sessionId}`;
}

export function getGuestSession(sessionId: number): GuestSessionEntry | null {
	try {
		const raw = window.sessionStorage.getItem(keyFor(sessionId));
		if (!raw) return null;
		const parsed = JSON.parse(raw) as Partial<GuestSessionEntry>;
		if (typeof parsed.token !== 'string' || !parsed.token) return null;
		return {
			token: parsed.token,
			participantId: parsed.participantId,
			displayName: parsed.displayName,
		};
	} catch {
		return null;
	}
}

export function setGuestSession(sessionId: number, entry: GuestSessionEntry): void {
	try {
		window.sessionStorage.setItem(keyFor(sessionId), JSON.stringify(entry));
	} catch {
		// Ignore storage errors
	}
}

export function clearGuestSession(sessionId: number): void {
	try {
		window.sessionStorage.removeItem(keyFor(sessionId));
	} catch {
		// Ignore storage errors
	}
}
