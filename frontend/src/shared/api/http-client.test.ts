import { AxiosHeaders } from 'axios';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { clearAccessToken, setAccessToken } from '@/shared/auth/token-storage';
import { httpClient, registerUnauthorizedHandler } from './http-client';
import { WS_CONNECTION_ID_HEADER } from './realtime/realtime-codes';
import { realtimeClient } from './realtime/realtime-client';

describe('httpClient', () => {
	beforeEach(() => {
		localStorage.clear();
		vi.restoreAllMocks();
	});

	it('attaches bearer token and Ws-Connection-Id header on requests', async () => {
		setAccessToken('jwt-123');
		vi.spyOn(realtimeClient, 'connectionId', 'get').mockReturnValue('conn-999');

		const adapter = vi.fn().mockResolvedValue({
			data: { ok: true },
			status: 200,
			statusText: 'OK',
			headers: new AxiosHeaders(),
			config: { headers: new AxiosHeaders() },
		});

		const response = await httpClient.get('auth/me', { adapter });
		expect(response.data).toEqual({ ok: true });

		const sentConfig = adapter.mock.calls[0][0];
		expect(sentConfig.headers.Authorization).toBe('Bearer jwt-123');
		expect(sentConfig.headers[WS_CONNECTION_ID_HEADER]).toBe('conn-999');
	});

	it('triggers unauthorized handler once on 401 when user token exists', async () => {
		setAccessToken('jwt-123');
		const onUnauthorized = vi.fn(() => clearAccessToken());
		registerUnauthorizedHandler(onUnauthorized);

		const adapter = vi.fn().mockRejectedValue({
			isAxiosError: true,
			message: 'Unauthorized',
			config: { headers: new AxiosHeaders() },
			response: {
				status: 401,
				data: { title: 'Unauthorized' },
				headers: new AxiosHeaders(),
			},
		});

		await expect(httpClient.get('auth/me', { adapter })).rejects.toMatchObject({
			status: 401,
		});
		expect(onUnauthorized).toHaveBeenCalledTimes(1);
	});
});
