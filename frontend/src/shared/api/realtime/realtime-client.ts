import {
	type HubConnection,
	HubConnectionBuilder,
	HubConnectionState,
	LogLevel,
} from '@microsoft/signalr';
import { HUB_URL } from '@/config/env';
import {
	MessageContentType,
	type WebSocketActionType,
	type WebSocketMessage,
} from './realtime-codes';

const RECEIVE_MESSAGE_METHOD = 'ReceiveMessage';
const MAX_RECONNECT_ATTEMPTS = 5;

export type RealtimeHandler<T = unknown> = (message: T, envelope: WebSocketMessage<T>) => void;

interface SubscriptionEntry {
	channel?: WebSocketActionType;
	codes: Set<MessageContentType>;
	handler: RealtimeHandler<unknown>;
}

export class RealtimeClient {
	private connection: HubConnection | null = null;
	private token = '';
	private connectedId: string | null = null;
	private connectPromise: Promise<string> | null = null;
	private pendingConnectReject: ((reason: Error) => void) | null = null;
	private pendingConnectResolve: ((id: string) => void) | null = null;
	private wasConnectedBefore = false;
	private awaitReconnectCallback = false;

	private readonly subscriptions = new Set<SubscriptionEntry>();
	private readonly reconnectCallbacks = new Set<() => void>();

	get connectionId(): string | null {
		return this.connectedId;
	}

	get state(): HubConnectionState {
		return this.connection?.state ?? HubConnectionState.Disconnected;
	}

	async connect(token: string): Promise<string> {
		if (
			this.connection &&
			this.token === token &&
			this.state === HubConnectionState.Connected &&
			this.connectedId
		) {
			return this.connectedId;
		}

		if (this.connectPromise && this.token === token) {
			return this.connectPromise;
		}

		if (this.connection) {
			await this.disconnect();
		}

		this.token = token;
		this.wasConnectedBefore = false;
		this.awaitReconnectCallback = false;

		const connection = new HubConnectionBuilder()
			.withUrl(HUB_URL, {
				accessTokenFactory: () => this.token,
				withCredentials: true,
			})
			.configureLogging(LogLevel.Warning)
			.withAutomaticReconnect({
				nextRetryDelayInMilliseconds: (retryContext) =>
					retryContext.previousRetryCount >= MAX_RECONNECT_ATTEMPTS
						? null
						: Math.min(1000 * Math.pow(2, retryContext.previousRetryCount), 30000),
			})
			.build();

		this.connection = connection;

		connection.on(RECEIVE_MESSAGE_METHOD, (envelope: WebSocketMessage<unknown>) => {
			if (this.connection === connection) this.dispatchEnvelope(envelope);
		});

		connection.onreconnecting(() => {
			if (this.connection !== connection) return;
			this.connectedId = null;
			this.awaitReconnectCallback = true;
		});

		connection.onreconnected(() => {
			// Server pushes a fresh WsConnected message; dispatchEnvelope triggers reconnectCallbacks.
		});

		this.connectPromise = new Promise<string>((resolve, reject) => {
			this.pendingConnectResolve = resolve;
			this.pendingConnectReject = reject;
			connection.onclose((error) => {
				if (this.connection !== connection) return;
				this.connectedId = null;
				this.connectPromise = null;
				if (this.pendingConnectResolve) {
					this.pendingConnectResolve = null;
					this.pendingConnectReject = null;
					reject(error ?? new Error('Realtime connection closed before ready'));
				}
			});
		});

		const ready = this.connectPromise;
		void connection.start().catch((error: Error) => {
			if (this.connection !== connection) return;
			this.connection = null;
			this.connectPromise = null;
			this.pendingConnectReject?.(error);
			this.pendingConnectReject = null;
			this.pendingConnectResolve = null;
		});
		return ready;
	}

	async disconnect(): Promise<void> {
		this.token = '';
		this.pendingConnectReject?.(new Error('Realtime connection stopped'));
		this.pendingConnectReject = null;
		this.connectedId = null;
		this.connectPromise = null;
		this.pendingConnectResolve = null;
		this.wasConnectedBefore = false;
		this.awaitReconnectCallback = false;
		if (this.connection) {
			const conn = this.connection;
			this.connection = null;
			await conn.stop();
		}
	}

	subscribe<T = unknown>(
		channel: WebSocketActionType | undefined,
		codes: MessageContentType[],
		handler: RealtimeHandler<T>,
	): () => void {
		const entry: SubscriptionEntry = {
			channel,
			codes: new Set(codes),
			handler: handler as RealtimeHandler<unknown>,
		};
		this.subscriptions.add(entry);
		return () => {
			this.subscriptions.delete(entry);
		};
	}

	onReconnected(callback: () => void): () => void {
		this.reconnectCallbacks.add(callback);
		return () => {
			this.reconnectCallbacks.delete(callback);
		};
	}

	/** Processes an incoming envelope. Exposed for unit testing. */
	dispatchEnvelope(envelope: WebSocketMessage<unknown>): void {
		const { messageContentType, message } = envelope.data;

		if (
			envelope.action === 'NotifyConnectionId' &&
			messageContentType === MessageContentType.WsConnected
		) {
			const newId = typeof message === 'string' ? message : String(message ?? '');
			this.connectedId = newId;
			if (this.pendingConnectResolve) {
				this.pendingConnectReject = null;
				this.pendingConnectResolve(newId);
				this.pendingConnectResolve = null;
			}
			if (this.wasConnectedBefore && this.awaitReconnectCallback) {
				this.awaitReconnectCallback = false;
				this.reconnectCallbacks.forEach((cb) => cb());
			}
			this.wasConnectedBefore = true;
		}

		for (const entry of this.subscriptions) {
			if (entry.channel && entry.channel !== envelope.action) {
				continue;
			}
			if (!entry.codes.has(messageContentType)) {
				continue;
			}
			entry.handler(message, envelope);
		}
	}
}

export const realtimeClient = new RealtimeClient();
