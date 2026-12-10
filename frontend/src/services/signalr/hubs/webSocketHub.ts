import {
    HubConnection,
    HubConnectionBuilder,
    HubConnectionState,
    LogLevel,
} from "@microsoft/signalr";

/** The hub a message belongs to: the message's `action`. Mirrors the backend's WebSocketEnum.ActionType. */
export const WebSocketAction = {
    WsConnectionId: "NotifyConnectionId",
    QuizSession: "QuizSessionHub",
    QuizLeaderboard: "QuizLeaderboardHub",
    QuizPublish: "QuizPublishHub",
} as const;

/** What a message says happened. Mirrors the backend's WebSocketEnum.MessageContentType numbers. */
export enum MessageContentType {
    SubscribeHub = 0,
    UnsubscribeHub = 1,
    WsConnected = 2,

    QuizSessionParticipantJoined = 100,
    QuizSessionParticipantLeft = 101,
    QuizSessionStarted = 102,
    QuizSessionQuestionStarted = 103,
    QuizSessionQuestionCompleted = 104,
    QuizSessionScoreUpdated = 105,
    QuizSessionCompleted = 106,
    QuizSessionEnded = 107,

    QuizLeaderboardUpdated = 200,

    QuizPublishSucceeded = 300,
    QuizPublishFailed = 301,
}

export interface WebSocketMessageData<T> {
    /** The connection of the request that caused the message. */
    senderId: string | null;
    messageContentType: MessageContentType;
    message: T;
}

/** The one shape every realtime message has. */
export interface WebSocketMessage<T> {
    action: string;
    data: WebSocketMessageData<T>;
}

/** Header that carries the realtime connection id on REST requests whose outcome is pushed back to it. */
export const WS_CONNECTION_ID_HEADER = "Ws-Connection-Id";

const RECEIVE_MESSAGE_METHOD = "ReceiveMessage";
const MAX_RECONNECT_ATTEMPTS = 5;

type MessageHandler = (message: unknown, envelope: WebSocketMessage<unknown>) => void;

/**
 * The realtime connection to /hubs/websocket. The server sends every message on one client method; this class
 * routes it by `messageContentType`. Changes go over REST with {@link connectionId} in the Ws-Connection-Id
 * header, never through the hub.
 */
export class WebSocketHubConnection {
    public connection: HubConnection | null = null;
    private readonly token: string;
    private readonly includeAuthHeader: boolean;
    private readonly handlers = new Map<MessageContentType, Set<MessageHandler>>();
    private connectedId: string | null = null;
    private onConnected: ((connectionId: string) => void) | null = null;

    constructor(token: string, includeAuthHeader = false) {
        this.token = token;
        this.includeAuthHeader = includeAuthHeader;
    }

    /** The id the server confirmed with its WsConnected message, or null before that. */
    get connectionId(): string | null {
        return this.connectedId;
    }

    get state(): HubConnectionState {
        return this.connection?.state ?? HubConnectionState.Disconnected;
    }

    /**
     * Connects and resolves with the connection id once the server has stored the connection
     * (its WsConnected message), so REST requests sent afterwards find it.
     */
    async start(): Promise<string> {
        const apiUrl = import.meta.env.VITE_API_URL || "http://localhost:5118";
        this.connection = new HubConnectionBuilder()
            .withUrl(`${apiUrl}/hubs/websocket`, {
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

        this.connection.on(RECEIVE_MESSAGE_METHOD, (envelope: WebSocketMessage<unknown>) =>
            this.dispatch(envelope)
        );
        // A reconnected connection has a new id; it is ready again when the server confirms it
        this.connection.onreconnecting(() => {
            this.connectedId = null;
        });

        const connected = new Promise<string>((resolve, reject) => {
            this.onConnected = resolve;
            this.connection?.onclose((error) => {
                if (this.onConnected) {
                    this.onConnected = null;
                    reject(error ?? new Error("Connection closed before it was ready"));
                }
            });
        });
        await this.connection.start();
        return connected;
    }

    async stop() {
        if (this.connection) {
            await this.connection.stop();
            this.connection = null;
        }
        this.connectedId = null;
        this.handlers.clear();
    }

    /** Listens to one content type; returns a function that stops listening. */
    on<T>(type: MessageContentType, handler: (message: T, envelope: WebSocketMessage<T>) => void): () => void {
        const handlers = this.handlers.get(type) ?? new Set<MessageHandler>();
        handlers.add(handler as MessageHandler);
        this.handlers.set(type, handlers);
        return () => this.off(type, handler as MessageHandler);
    }

    off(type: MessageContentType, handler?: MessageHandler) {
        if (!handler) {
            this.handlers.delete(type);
            return;
        }
        this.handlers.get(type)?.delete(handler);
    }

    /** Headers for a REST request made on behalf of this connection. */
    requestHeaders(): Record<string, string> {
        if (!this.connectedId) {
            throw new Error("Connection not established");
        }
        return this.includeAuthHeader
            ? {
                [WS_CONNECTION_ID_HEADER]: this.connectedId,
                Authorization: `Bearer ${this.token}`,
            }
            : { [WS_CONNECTION_ID_HEADER]: this.connectedId };
    }

    private dispatch(envelope: WebSocketMessage<unknown>) {
        const { messageContentType, message } = envelope.data;
        if (
            envelope.action === WebSocketAction.WsConnectionId &&
            messageContentType === MessageContentType.WsConnected
        ) {
            this.connectedId = message as string;
            this.onConnected?.(this.connectedId);
            this.onConnected = null;
        }

        this.handlers.get(messageContentType)?.forEach((handler) => handler(message, envelope));
    }
}

export default WebSocketHubConnection;
