import { useState, useEffect } from 'react';
import QuizSessionHubConnection, {
  ParticipantJoinedEvent,
  QuestionData,
  QuizResults
} from '@/services/signalr/hubs/quizSessionHub';
import { QuizSessionState } from '../../types/quizSession';

interface UseQuizEventsParams {
  hubConnection: QuizSessionHubConnection | null;
}

interface UseQuizEventsResult {
  participants: ParticipantJoinedEvent[];
  currentQuestion: QuestionData | null;
  isSessionStarted: boolean;
  quizResults: QuizResults | null;
  sessionState: QuizSessionState;
}

const toSessionState = (state: string): QuizSessionState | null =>
  Object.values(QuizSessionState).includes(state as QuizSessionState) ? (state as QuizSessionState) : null;

/**
 * Hook that follows a live quiz session's realtime messages for the host
 */
export const useQuizEvents = ({ hubConnection }: UseQuizEventsParams): UseQuizEventsResult => {
  const [participants, setParticipants] = useState<ParticipantJoinedEvent[]>([]);
  const [currentQuestion, setCurrentQuestion] = useState<QuestionData | null>(null);
  const [isSessionStarted, setIsSessionStarted] = useState<boolean>(false);
  const [quizResults, setQuizResults] = useState<QuizResults | null>(null);
  const [sessionState, setSessionState] = useState<QuizSessionState>(QuizSessionState.WaitingToStart);

  useEffect(() => {
    if (!hubConnection) return;

    const unsubscribes = [
      hubConnection.onParticipantJoined((data) => {
        setParticipants((prev) => {
          const existingIndex = prev.findIndex((p) => p.userId === data.userId);
          if (existingIndex >= 0) {
            const updated = [...prev];
            updated[existingIndex] = data;
            return updated;
          }
          return [...prev, data];
        });
      }),

      hubConnection.onParticipantLeft((data) => {
        setParticipants((prev) => prev.filter((p) => p.userId !== data.userId));
      }),

      hubConnection.onSessionStarted(() => {
        setIsSessionStarted(true);
      }),

      hubConnection.onNewQuestion((data) => {
        setCurrentQuestion(data);
      }),

      hubConnection.onScoreUpdate((data) => {
        setParticipants((prev) =>
          prev.map((p) => (p.userId === data.userId ? { ...p, score: data.score } : p))
        );
      }),

      hubConnection.onSessionStateChanged((state) => {
        const mapped = toSessionState(state);
        if (mapped) {
          setSessionState(mapped);
        }
        if (mapped === QuizSessionState.Active) {
          setIsSessionStarted(true);
        }
      }),

      hubConnection.onQuizEnded((results) => {
        setQuizResults(results);
        setIsSessionStarted(false);
        setSessionState(QuizSessionState.Ended);
      }),
    ];

    return () => unsubscribes.forEach((unsubscribe) => unsubscribe());
  }, [hubConnection]);

  return {
    participants,
    currentQuestion,
    isSessionStarted,
    quizResults,
    sessionState
  };
};
