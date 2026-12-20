import { AxiosError, AxiosHeaders } from 'axios';
import { describe, expect, it, vi } from 'vitest';
import { API_ERROR_MESSAGES } from './api-error';
import { parseAxiosErrorToApiError } from './problem-details';

function makeAxiosResponseError(
	status: number,
	data: unknown,
	headers: Record<string, string> = {},
) {
	return new AxiosError(
		`Request failed with status code ${status}`,
		'ERR_BAD_REQUEST',
		undefined,
		undefined,
		{
			status,
			statusText: 'Error',
			headers: new AxiosHeaders(headers),
			config: { headers: new AxiosHeaders() },
			data,
		},
	);
}

describe('parseAxiosErrorToApiError', () => {
	it('maps validation errors dictionary', () => {
		const err = makeAxiosResponseError(400, {
			title: 'Validation error',
			errors: { Name: ['Name is required'] },
		});
		const apiErr = parseAxiosErrorToApiError(err);
		expect(apiErr.status).toBe(400);
		expect(apiErr.fieldErrors).toEqual({ Name: ['Name is required'] });
	});

	it('maps publish validation errors array', () => {
		const err = makeAxiosResponseError(400, {
			title: 'Publish failed',
			errors: [{ questionIndex: 0, field: 'title', message: 'Missing question text' }],
		});
		const apiErr = parseAxiosErrorToApiError(err);
		expect(apiErr.publishErrors).toEqual([
			{ questionIndex: 0, field: 'title', message: 'Missing question text' },
		]);
		expect(apiErr.fieldErrors).toBeUndefined();
	});

	it('maps 403 and 404 to fixed messages', () => {
		expect(parseAxiosErrorToApiError(makeAxiosResponseError(403, {})).message).toBe(
			API_ERROR_MESSAGES.forbidden,
		);
		expect(parseAxiosErrorToApiError(makeAxiosResponseError(404, {})).message).toBe(
			API_ERROR_MESSAGES.notFound,
		);
	});

	it('maps 409 account conflict code', () => {
		const apiErr = parseAxiosErrorToApiError(
			makeAxiosResponseError(409, {
				detail: 'Email already exists.',
				code: 'DuplicateEmail',
			}),
		);
		expect(apiErr.status).toBe(409);
		expect(apiErr.code).toBe('DuplicateEmail');
		expect(apiErr.message).toBe('Email already exists.');
	});

	it('maps 429 with Retry-After header', () => {
		const apiErr = parseAxiosErrorToApiError(
			makeAxiosResponseError(429, {}, { 'retry-after': '12' }),
		);
		expect(apiErr.retryAfter).toBe(12);
		expect(apiErr.message).toBe(API_ERROR_MESSAGES.rateLimited(12));
	});

	it('hides 5xx detail', () => {
		const apiErr = parseAxiosErrorToApiError(
			makeAxiosResponseError(500, { detail: 'SQL stack trace' }),
		);
		expect(apiErr.detail).toBeUndefined();
		expect(apiErr.message).toBe(API_ERROR_MESSAGES.serverError);
	});

	it('maps network errors when no response is present', () => {
		const err = new AxiosError('Network Error', 'ERR_NETWORK');
		const apiErr = parseAxiosErrorToApiError(err);
		expect(apiErr.isNetworkError).toBe(true);
		expect(apiErr.message).toBe(API_ERROR_MESSAGES.networkError);
	});

	it('localizes known assignment and exam conflict messages when Vietnamese is active', async () => {
		vi.resetModules();
		vi.doMock('@/lib/language', () => ({
			isVietnamese: true,
			localize: (_en: string, viText: string) => viText,
		}));
		const { parseAxiosErrorToApiError: parseVi } = await import('./problem-details');
		const err = makeAxiosResponseError(409, {
			title: 'Conflict',
			detail: "This exam's answers have been released, so it no longer accepts submissions.",
		});
		const apiErr = parseVi(err);
		expect(apiErr.status).toBe(409);
		expect(apiErr.message).toBe(
			'Đáp án bài kiểm tra đã được công bố nên không còn nhận bài nộp.',
		);
		vi.doUnmock('@/lib/language');
		vi.resetModules();
	});
});
