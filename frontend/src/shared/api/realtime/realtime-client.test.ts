import { describe, expect, it, vi } from 'vitest';
import { MessageContentType, WebSocketAction } from './realtime-codes';
import { RealtimeClient } from './realtime-client';

describe('RealtimeClient', () => {
	it('stores connectionId on WsConnected and dispatches subscribed messages', () => {
		const client = new RealtimeClient();
		const handler = vi.fn();
		const unsub = client.subscribe(
			WebSocketAction.QuizSession,
			[MessageContentType.QuizSessionParticipantJoined],
			handler,
		);

		client.dispatchEnvelope({
			action: WebSocketAction.WsConnectionId,
			data: {
				senderId: null,
				messageContentType: MessageContentType.WsConnected,
				message: 'conn-1',
			},
		});

		expect(client.connectionId).toBe('conn-1');

		client.dispatchEnvelope({
			action: WebSocketAction.QuizSession,
			data: {
				senderId: 'conn-2',
				messageContentType: MessageContentType.QuizSessionParticipantJoined,
				message: { participantId: 42 },
			},
		});

		expect(handler).toHaveBeenCalledTimes(1);
		expect(handler).toHaveBeenCalledWith(
			{ participantId: 42 },
			expect.objectContaining({ action: WebSocketAction.QuizSession }),
		);

		unsub();
		client.dispatchEnvelope({
			action: WebSocketAction.QuizSession,
			data: {
				senderId: 'conn-2',
				messageContentType: MessageContentType.QuizSessionParticipantJoined,
				message: { participantId: 43 },
			},
		});
		expect(handler).toHaveBeenCalledTimes(1);
	});

	it('invokes onReconnected callbacks after a reconnect WsConnected envelope', () => {
		const client = new RealtimeClient();
		const onReconnect = vi.fn();
		client.onReconnected(onReconnect);

		client.dispatchEnvelope({
			action: WebSocketAction.WsConnectionId,
			data: {
				senderId: null,
				messageContentType: MessageContentType.WsConnected,
				message: 'conn-1',
			},
		});
		expect(onReconnect).not.toHaveBeenCalled();

		// Simulate SignalR reconnecting transition
		(client as unknown as { awaitReconnectCallback: boolean }).awaitReconnectCallback = true;

		client.dispatchEnvelope({
			action: WebSocketAction.WsConnectionId,
			data: {
				senderId: null,
				messageContentType: MessageContentType.WsConnected,
				message: 'conn-2',
			},
		});

		expect(client.connectionId).toBe('conn-2');
		expect(onReconnect).toHaveBeenCalledTimes(1);
	});
});
