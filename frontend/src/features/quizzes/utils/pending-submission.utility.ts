import type { SubmitResultRequest } from '../models/request/submit-result.request';

export interface PendingSubmissionEntry {
	userId: number;
	scopeKey: string;
	clientSubmissionId: string;
	payload: SubmitResultRequest;
	submittedAt: number;
}

const KEY_PREFIX = 'quizmate-pending-submission:';

export function buildSubmissionScopeKey(params: {
	quizId: number;
	publishedId?: number | null;
	assignmentId?: number;
	retryOfResultId?: number;
}): string {
	if (params.assignmentId) return `assignment:${params.assignmentId}`;
	if (params.retryOfResultId) return `retry:${params.retryOfResultId}`;
	// Key solo attempts by quizId (not publishedId) so a republish after timeout cannot bypass F5 recovery.
	return `solo:${params.quizId}`;
}

function storageKey(userId: number, scopeKey: string): string {
	return `${KEY_PREFIX}${userId}:${scopeKey}`;
}

export function savePendingSubmission(entry: PendingSubmissionEntry): boolean {
	try {
		window.sessionStorage.setItem(storageKey(entry.userId, entry.scopeKey), JSON.stringify(entry));
		return true;
	} catch {
		// Caller surfaces a warning so reload recovery is never implied when storage fails.
		return false;
	}
}

export function loadPendingSubmission(
	userId: number,
	scopeKey: string,
): PendingSubmissionEntry | null {
	try {
		const raw = window.sessionStorage.getItem(storageKey(userId, scopeKey));
		if (!raw) return null;
		const parsed = JSON.parse(raw) as Partial<PendingSubmissionEntry>;
		if (
			parsed.userId !== userId ||
			parsed.scopeKey !== scopeKey ||
			typeof parsed.clientSubmissionId !== 'string' ||
			!parsed.clientSubmissionId ||
			!parsed.payload ||
			typeof parsed.payload !== 'object'
		) {
			return null;
		}
		return parsed as PendingSubmissionEntry;
	} catch {
		return null;
	}
}

export function clearPendingSubmission(userId: number, scopeKey: string): void {
	try {
		window.sessionStorage.removeItem(storageKey(userId, scopeKey));
	} catch {
		// Safe to ignore when sessionStorage is unavailable.
	}
}
