// Remembers which checked turn is on screen, so a reload shows its feedback again
// instead of jumping to the next challenge. Storage may be blocked: then it only lasts in memory.
const key = (sessionId: number) => `quizmate.arcade.view.${sessionId}`;

export function readView(sessionId: number): number | undefined {
	try {
		const value = sessionStorage.getItem(key(sessionId));
		return value === null ? undefined : Number(value);
	} catch {
		return undefined;
	}
}

export function writeView(sessionId: number, position: number | undefined) {
	try {
		if (position === undefined) sessionStorage.removeItem(key(sessionId));
		else sessionStorage.setItem(key(sessionId), String(position));
	} catch {
		// Nothing to do: the view still works for this page load.
	}
}
