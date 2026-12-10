import { useEffect, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
    getQuizLeaderboard,
    QuizLeaderboardResponse,
    QuizLeaderboardUpdatedMessage,
    subscribeQuizLeaderboard,
    unsubscribeQuizLeaderboard,
} from "@/api/leaderboard";
import { useAuth } from "@/features/auth/hooks/useAuth";
import WebSocketHubConnection, { MessageContentType } from "@/services/signalr/hubs/webSocketHub";

export const quizLeaderboardQueryKey = (quizId: number, top: number) =>
    ["quiz-leaderboard", quizId, top] as const;

export const useQuizLeaderboard = (quizId: number, top = 10) => {
    const { isAuthenticated, token, user } = useAuth();
    const queryClient = useQueryClient();
    const [isLive, setIsLive] = useState(false);

    const query = useQuery({
        queryKey: quizLeaderboardQueryKey(quizId, top),
        queryFn: () => getQuizLeaderboard(quizId, top),
        enabled: isAuthenticated && quizId > 0,
    });

    useEffect(() => {
        if (!isAuthenticated || !token || quizId <= 0) {
            setIsLive(false);
            return;
        }

        let active = true;
        let subscribed = false;
        const hub = new WebSocketHubConnection(token);

        const subscribe = async () => {
            await subscribeQuizLeaderboard(quizId, hub.requestHeaders());
            if (active) {
                subscribed = true;
                setIsLive(true);
            }
        };

        const offUpdated = hub.on<QuizLeaderboardUpdatedMessage>(
            MessageContentType.QuizLeaderboardUpdated,
            (message) => {
                if (!active || message.quizId !== quizId) {
                    return;
                }

                const key = quizLeaderboardQueryKey(quizId, top);
                const visibleEntries = message.entries.slice(0, top);
                const currentUserEntry = user
                    ? visibleEntries.find((entry) => entry.userId === user.id) ?? null
                    : null;

                queryClient.setQueryData<QuizLeaderboardResponse>(key, (previous) => ({
                    quizId,
                    entries: visibleEntries,
                    currentUserRank:
                        currentUserEntry?.rank ?? previous?.currentUserRank ?? null,
                    currentUserEntry:
                        currentUserEntry ?? previous?.currentUserEntry ?? null,
                    totalRankedUsers: message.totalRankedUsers,
                }));

                // Refresh when the signed-in user sits outside the pushed top N.
                if (user && !currentUserEntry) {
                    void queryClient.invalidateQueries({ queryKey: key });
                }
            }
        );

        let offReconnected: (() => void) | undefined;

        hub.start()
            .then(async () => {
                if (!active) {
                    return;
                }
                offReconnected = hub.on<string>(MessageContentType.WsConnected, () => {
                    if (active) {
                        void subscribe().catch(() => {
                            if (active) {
                                setIsLive(false);
                            }
                        });
                    }
                });
                await subscribe();
            })
            .catch(() => {
                if (active) {
                    setIsLive(false);
                }
            });

        return () => {
            active = false;
            setIsLive(false);
            offUpdated();
            offReconnected?.();

            const cleanup = async () => {
                if (subscribed && hub.connectionId) {
                    await unsubscribeQuizLeaderboard(quizId, hub.requestHeaders()).catch(
                        () => undefined
                    );
                }
                await hub.stop().catch(() => undefined);
            };
            void cleanup();
        };
    }, [isAuthenticated, token, quizId, top, user, queryClient]);

    return {
        ...query,
        isLive,
    };
};
