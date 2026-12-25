import { HubConnection, HubConnectionBuilder, HubConnectionState, LogLevel } from '@microsoft/signalr';
import { HUB_URL } from '@/config/env';
import type { WebSocketMessage } from './realtime-codes';

type MessageHandler = (message: WebSocketMessage) => void;

class RealtimeClient {
	private connection: HubConnection | null = null;
	private listeners = new Set<MessageHandler>();
	private _connectionId: string | null = null;
	private connectPromise: Promise<void> | null = null;

	get connectionId(): string | null {
		return this._connectionId;
	}

	subscribe(handler: MessageHandler): () => void {
		this.listeners.add(handler);
		return () => {
			this.listeners.delete(handler);
		};
	}

	async connect(getToken: () => string | null): Promise<void> {
		if (this.connection?.state === HubConnectionState.Connected) return;
		if (this.connectPromise) return this.connectPromise;

		if (!this.connection) {
			this.connection = new HubConnectionBuilder()
				.withUrl(HUB_URL, {
					accessTokenFactory: () => getToken() ?? '',
				})
				.withAutomaticReconnect([0, 2000, 5000, 10000, 30000])
				.configureLogging(LogLevel.Warning)
				.build();

			this.connection.on('ReceiveMessage', (payload: WebSocketMessage) => {
				if (payload?.data?.messageContentType === 2 && typeof payload.data.message === 'string') {
					this._connectionId = payload.data.message;
				}
				for (const listener of this.listeners) {
					listener(payload);
				}
			});

			this.connection.onreconnected((id) => {
				this._connectionId = id ?? this._connectionId;
			});

			this.connection.onclose(() => {
				this._connectionId = null;
			});
		}

		this.connectPromise = this.connection
			.start()
			.then(() => {
				this._connectionId = this.connection?.connectionId ?? this._connectionId;
			})
			.finally(() => {
				this.connectPromise = null;
			});

		return this.connectPromise;
	}

	async disconnect(): Promise<void> {
		this._connectionId = null;
		if (!this.connection) return;
		const current = this.connection;
		this.connection = null;
		if (current.state !== HubConnectionState.Disconnected) {
			await current.stop();
		}
	}
}

export const realtimeClient = new RealtimeClient();
