import { useState, useEffect } from "react";
import { HubConnectionState } from "@microsoft/signalr";
import QuizSessionHubConnection from "@/services/signalr/hubs/quizSessionHub";

interface UseQuizSessionHubParams {
    sessionId: number | undefined;
    token?: string;
    includeAuthHeader?: boolean;
}

interface UseQuizSessionHubResult {
    connection: QuizSessionHubConnection | null;
    connectionState: HubConnectionState;
    connectionError: string | null;
}

/**
 * Hook that opens the realtime connection for a quiz session. The connection is returned once the server has
 * stored it, so the caller can join the session over REST right away.
 */
export const useQuizSessionHub = ({
    sessionId,
    token,
    includeAuthHeader = false,
}: UseQuizSessionHubParams): UseQuizSessionHubResult => {
    const [connection, setConnection] = useState<QuizSessionHubConnection | null>(null);
    const [connectionState, setConnectionState] = useState<HubConnectionState>(
        HubConnectionState.Disconnected
    );
    const [connectionError, setConnectionError] = useState<string | null>(null);

    useEffect(() => {
        if (!sessionId) {
            setConnectionError("No session ID provided");
            return;
        }

        if (!token) {
            setConnectionError("Authentication token required");
            return;
        }

        let mounted = true;
        const hubConnection = new QuizSessionHubConnection(token, includeAuthHeader);

        const startConnection = async () => {
            try {
                setConnectionState(HubConnectionState.Connecting);
                await hubConnection.start();
                if (!mounted) return;

                hubConnection.connection?.onreconnecting(() => setConnectionState(HubConnectionState.Reconnecting));
                hubConnection.connection?.onreconnected(() => setConnectionState(HubConnectionState.Connected));
                hubConnection.connection?.onclose((error) => {
                    setConnectionState(HubConnectionState.Disconnected);
                    if (error) {
                        setConnectionError(`Connection closed with error: ${error}`);
                    }
                });

                setConnection(hubConnection);
                setConnectionState(HubConnectionState.Connected);
                setConnectionError(null);
            } catch (err) {
                if (!mounted) return;
                const error = err as Error;
                console.error("Error starting the realtime connection:", error);
                setConnectionError(`Failed to connect: ${error.message}`);
                setConnectionState(HubConnectionState.Disconnected);
            }
        };

        startConnection();

        return () => {
            mounted = false;
            setConnection(null);
            hubConnection.stop();
        };
    }, [sessionId, token, includeAuthHeader]);

    return {
        connection,
        connectionState,
        connectionError,
    };
};
