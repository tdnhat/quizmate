import { describe, expect, it, vi } from 'vitest';

const connections = vi.hoisted(() => [] as Array<{ stop: ReturnType<typeof vi.fn> }>);
vi.mock('@microsoft/signalr', async (importOriginal) => {
	const actual = await importOriginal<typeof import('@microsoft/signalr')>();
	class FakeBuilder {
		withUrl() {
			return this;
		}
		configureLogging() {
			return this;
		}
		withAutomaticReconnect() {
			return this;
		}
		build() {
			const handlers: Array<(error?: Error) => void> = [];
			const connection = {
				state: actual.HubConnectionState.Connected,
				on: vi.fn(),
				onreconnecting: vi.fn(),
				onreconnected: vi.fn(),
				onclose: (cb: (error?: Error) => void) => handlers.push(cb),
				start: vi.fn().mockResolvedValue(undefined),
				stop: vi.fn(async () => handlers.forEach((cb) => cb())),
			};
			connections.push(connection);
			return connection;
		}
	}
	return { ...actual, HubConnectionBuilder: FakeBuilder };
});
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

	it('moves waiting callers to the replacement connection and reports it as a reconnect', async () => {
		const client = new RealtimeClient();
		const onReconnect = vi.fn();
		client.onReconnected(onReconnect);
		const connected = (id: string) =>
			client.dispatchEnvelope({
				action: WebSocketAction.WsConnectionId,
				data: { senderId: null, messageContentType: MessageContentType.WsConnected, message: id },
			});

		const before = connections.length;
		const first = client.connect('token-a');
		const second = client.connect('token-b');
		await vi.waitFor(() => expect(connections.length).toBe(before + 2));
		connected('conn-b');

		await expect(first).resolves.toBe('conn-b');
		await expect(second).resolves.toBe('conn-b');
		expect(connections.at(-2)?.stop).toHaveBeenCalledTimes(1);
		expect(onReconnect).toHaveBeenCalledTimes(1);

		const fresh = new RealtimeClient();
		const freshReconnect = vi.fn();
		fresh.onReconnected(freshReconnect);
		const ready = fresh.connect('token-c');
		fresh.dispatchEnvelope({
			action: WebSocketAction.WsConnectionId,
			data: { senderId: null, messageContentType: MessageContentType.WsConnected, message: 'conn-c' },
		});
		await expect(ready).resolves.toBe('conn-c');
		expect(freshReconnect).not.toHaveBeenCalled();
	});

	it('opens one replacement connection when several callers swap the token in the same tick', async () => {
		const client = new RealtimeClient();
		void client.connect('token-a');
		const before = connections.length;

		const first = client.connect('token-b');
		const second = client.connect('token-b');
		client.dispatchEnvelope({
			action: WebSocketAction.WsConnectionId,
			data: { senderId: null, messageContentType: MessageContentType.WsConnected, message: 'conn-b' },
		});

		await expect(first).resolves.toBe('conn-b');
		await expect(second).resolves.toBe('conn-b');
		expect(connections.length).toBe(before + 1);
		expect(connections[before - 1].stop).toHaveBeenCalledTimes(1);
	});

	it('rejects a waiting caller when the session disconnects', async () => {
		const client = new RealtimeClient();
		const pending = client.connect('token-a');
		await client.disconnect();
		await expect(pending).rejects.toThrow('Realtime connection stopped');
	});
});
