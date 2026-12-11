import { useEffect, useRef } from 'react';
import type { MessageContentType, WebSocketActionType } from './realtime-codes';
import { type RealtimeHandler, realtimeClient } from './realtime-client';

export interface UseRealtimeOptions {
	enabled?: boolean;
	onReconnected?: () => void;
}

export function useRealtime<T = unknown>(
	channel: WebSocketActionType | undefined,
	codes: MessageContentType[],
	handler: RealtimeHandler<T>,
	options: UseRealtimeOptions = {},
): void {
	const { enabled = true, onReconnected } = options;
	const handlerRef = useRef(handler);
	handlerRef.current = handler;

	const reconnectRef = useRef(onReconnected);
	reconnectRef.current = onReconnected;

	const codesKey = codes.join(',');

	useEffect(() => {
		if (!enabled) return;

		const parsedCodes = codesKey
			? (codesKey.split(',').map(Number) as MessageContentType[])
			: [];

		const unsubscribeMessages = realtimeClient.subscribe<T>(
			channel,
			parsedCodes,
			(message, envelope) => {
				handlerRef.current(message, envelope);
			},
		);

		const unsubscribeReconnect = reconnectRef.current
			? realtimeClient.onReconnected(() => {
					reconnectRef.current?.();
				})
			: undefined;

		return () => {
			unsubscribeMessages();
			unsubscribeReconnect?.();
		};
	}, [channel, codesKey, enabled]);
}
