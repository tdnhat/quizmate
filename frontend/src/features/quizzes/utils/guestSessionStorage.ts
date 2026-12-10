export interface GuestSessionData {
    sessionId: number;
    joinCode: string;
    guestId: string;
    displayName: string;
    token: string;
    expiresAt: string;
}

const storageKey = (sessionId: number) => `quizmate:guest-session:${sessionId}`;

export const saveGuestSession = (data: GuestSessionData): void => {
    try {
        sessionStorage.setItem(storageKey(data.sessionId), JSON.stringify(data));
    } catch (error) {
        console.error("Failed to save guest session:", error);
    }
};

export const getGuestSession = (sessionId: number): GuestSessionData | null => {
    try {
        const raw = sessionStorage.getItem(storageKey(sessionId));
        if (!raw) return null;

        const parsed = JSON.parse(raw) as GuestSessionData;
        if (!parsed.token || !parsed.expiresAt || Date.parse(parsed.expiresAt) <= Date.now()) {
            sessionStorage.removeItem(storageKey(sessionId));
            return null;
        }
        return parsed;
    } catch {
        sessionStorage.removeItem(storageKey(sessionId));
        return null;
    }
};

export const clearGuestSession = (sessionId: number): void => {
    try {
        sessionStorage.removeItem(storageKey(sessionId));
    } catch {
        // Ignore storage errors
    }
};
