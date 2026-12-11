import { describe, expect, it, vi } from 'vitest';
import type { QuizPublishResponse } from '../models/response/quiz-draft.response';
import { pollPublishTracking } from './poll-publish-tracking.utility';

const tracking = (status: string): QuizPublishResponse => ({
	trackingId: 1,
	quizId: 7,
	status,
	publishedId: null,
	errorMessage: null,
	createdAt: '2026-12-11T00:00:00Z',
	completedAt: null,
});

const noWait = () => Promise.resolve();

describe('pollPublishTracking', () => {
	it('keeps polling until a final status', async () => {
		const fetch = vi
			.fn()
			.mockResolvedValueOnce(tracking('Pending'))
			.mockRejectedValueOnce(new Error('network'))
			.mockResolvedValueOnce(tracking('Succeeded'));
		const outcome = await pollPublishTracking(fetch, {
			signal: new AbortController().signal,
			wait: noWait,
		});
		expect(outcome).toEqual({ kind: 'final', tracking: tracking('Succeeded') });
		expect(fetch).toHaveBeenCalledTimes(3);
	});

	it('stops at the timeout', async () => {
		const fetch = vi.fn().mockResolvedValue(tracking('Pending'));
		const outcome = await pollPublishTracking(fetch, {
			signal: new AbortController().signal,
			intervalMs: 3_000,
			timeoutMs: 120_000,
			wait: noWait,
		});
		expect(outcome).toEqual({ kind: 'timeout' });
		expect(fetch).toHaveBeenCalledTimes(40);
	});

	it('rethrows the last error when every request failed', async () => {
		const fetch = vi.fn().mockRejectedValue(new Error('down'));
		await expect(
			pollPublishTracking(fetch, {
				signal: new AbortController().signal,
				timeoutMs: 9_000,
				wait: noWait,
			}),
		).rejects.toThrow('down');
	});

	it('returns cancelled once aborted', async () => {
		const controller = new AbortController();
		controller.abort();
		const fetch = vi.fn();
		const outcome = await pollPublishTracking(fetch, {
			signal: controller.signal,
			wait: noWait,
		});
		expect(outcome).toEqual({ kind: 'cancelled' });
		expect(fetch).not.toHaveBeenCalled();
	});
});
