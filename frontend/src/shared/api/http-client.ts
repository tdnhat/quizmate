import axios, { type InternalAxiosRequestConfig } from 'axios';
import { API_BASE_URL } from '@/config/env';
import { language } from '@/lib/language';
import { getGuestSession } from '@/shared/auth/guest-token-storage';
import { getAccessToken } from '@/shared/auth/token-storage';
import { parseAxiosErrorToApiError } from './problem-details';
import { WS_CONNECTION_ID_HEADER } from './realtime/realtime-codes';
import { realtimeClient } from './realtime/realtime-client';

declare module 'axios' {
	export interface AxiosRequestConfig {
		authMode?: 'user' | 'guest' | 'none';
		guestSessionId?: number;
	}
}

type UnauthorizedHandler = () => void;

let unauthorizedHandler: UnauthorizedHandler | null = null;
let handlingUnauthorized = false;

export function registerUnauthorizedHandler(handler: UnauthorizedHandler): void {
	unauthorizedHandler = handler;
}

export const httpClient = axios.create({
	baseURL: API_BASE_URL,
	timeout: 15_000,
	headers: {
		'Content-Type': 'application/json',
		'Accept-Language': language,
	},
});

function resolveBearerToken(config: InternalAxiosRequestConfig): string | null {
	const mode = config.authMode ?? 'user';
	if (mode === 'none') return null;
	if (mode === 'guest' && config.guestSessionId !== undefined) {
		return getGuestSession(config.guestSessionId)?.token ?? null;
	}
	return getAccessToken();
}

httpClient.interceptors.request.use(
	(config) => {
		if (!config.headers.Authorization) {
			const token = resolveBearerToken(config);
			if (token) {
				config.headers.Authorization = `Bearer ${token}`;
			}
		}

		const connectionId = realtimeClient.connectionId;
		if (connectionId && !config.headers[WS_CONNECTION_ID_HEADER]) {
			config.headers[WS_CONNECTION_ID_HEADER] = connectionId;
		}

		return config;
	},
	(error) => Promise.reject(error),
);

httpClient.interceptors.response.use(
	(response) => response,
	(error: unknown) => {
		const apiError = parseAxiosErrorToApiError(error);

		const isGuestRequest =
			axios.isAxiosError(error) && error.config?.authMode === 'guest';

		if (
			apiError.status === 401 &&
			!isGuestRequest &&
			getAccessToken() &&
			!handlingUnauthorized
		) {
			handlingUnauthorized = true;
			try {
				unauthorizedHandler?.();
			} finally {
				queueMicrotask(() => {
					handlingUnauthorized = false;
				});
			}
		}

		return Promise.reject(apiError);
	},
);
