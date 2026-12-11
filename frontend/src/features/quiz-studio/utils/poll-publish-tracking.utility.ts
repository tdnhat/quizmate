import type { QuizPublishResponse } from '../models/response/quiz-draft.response';

export const PUBLISH_POLL_INTERVAL_MS = 3_000;
export const PUBLISH_POLL_TIMEOUT_MS = 120_000;

const FINAL_STATUSES = new Set(['Succeeded', 'Failed']);

export type PublishPollOutcome =
	| { kind: 'final'; tracking: QuizPublishResponse }
	| { kind: 'timeout' }
	| { kind: 'cancelled' };

export interface PollPublishOptions {
	signal: AbortSignal;
	intervalMs?: number;
	timeoutMs?: number;
	wait?: (ms: number, signal: AbortSignal) => Promise<void>;
}

function defaultWait(ms: number, signal: AbortSignal): Promise<void> {
	return new Promise((resolve) => {
		const id = setTimeout(resolve, ms);
		signal.addEventListener('abort', () => {
			clearTimeout(id);
			resolve();
		});
	});
}

/**
 * Polls a publish tracking until it reaches a final status, the timeout passes, or `signal` aborts.
 * A failed request is retried on the next tick; the last request error is rethrown on timeout
 * so the caller can report it instead of leaving the screen busy.
 */
export async function pollPublishTracking(
	fetchTracking: () => Promise<QuizPublishResponse>,
	{
		signal,
		intervalMs = PUBLISH_POLL_INTERVAL_MS,
		timeoutMs = PUBLISH_POLL_TIMEOUT_MS,
		wait = defaultWait,
	}: PollPublishOptions,
): Promise<PublishPollOutcome> {
	let elapsed = 0;
	let lastError: unknown;
	while (elapsed < timeoutMs) {
		await wait(intervalMs, signal);
		elapsed += intervalMs;
		if (signal.aborted) return { kind: 'cancelled' };
		try {
			const tracking = await fetchTracking();
			lastError = undefined;
			if (FINAL_STATUSES.has(tracking.status)) return { kind: 'final', tracking };
		} catch (error) {
			lastError = error;
		}
		if (signal.aborted) return { kind: 'cancelled' };
	}
	if (lastError !== undefined) throw lastError;
	return { kind: 'timeout' };
}
