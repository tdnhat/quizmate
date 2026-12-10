import { useCallback, useState } from "react";
import type QuizSessionHubConnection from "@/services/signalr/hubs/quizSessionHub";

interface UseQuizActionsParams {
  hubConnection: QuizSessionHubConnection | null;
  sessionId: number;
}

interface UseQuizActionsResult {
  startSession: () => Promise<void>;
  nextQuestion: () => Promise<void>;
  endSession: () => Promise<boolean>;
  isLoading: boolean;
  error: string | null;
}

export const useQuizActions = ({
  hubConnection,
  sessionId,
}: UseQuizActionsParams): UseQuizActionsResult => {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const runAction = useCallback(async (
    action: (connection: QuizSessionHubConnection) => Promise<void>,
    failureMessage: string,
  ) => {
    if (!hubConnection) {
      setError("Connection not established. Please try again.");
      return false;
    }

    setError(null);
    setIsLoading(true);
    try {
      await action(hubConnection);
      return true;
    } catch (error) {
      console.error(failureMessage, error);
      setError(failureMessage);
      return false;
    } finally {
      setIsLoading(false);
    }
  }, [hubConnection]);

  const startSession = useCallback(async () => {
    await runAction(
      connection => connection.startSession(sessionId),
      "Failed to start session. Please try again.",
    );
  }, [runAction, sessionId]);

  const nextQuestion = useCallback(async () => {
    await runAction(async connection => {
      await connection.nextQuestion(sessionId);
      // Keep the transition visible while the next realtime state arrives.
      await new Promise(resolve => setTimeout(resolve, 100));
    }, "Failed to advance to the next question. Please try again.");
  }, [runAction, sessionId]);

  const endSession = useCallback(() => runAction(
    connection => connection.endSession(sessionId),
    "Failed to end session. Please try again.",
  ), [runAction, sessionId]);

  return { startSession, nextQuestion, endSession, isLoading, error };
};
