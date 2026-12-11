import { useState, useEffect, useCallback, useRef } from "react";
import { useAuth } from "@/features/auth/hooks/useAuth";
import { HubConnectionState } from "@microsoft/signalr";
import { QuizSessionState } from "../../types/quizSession";
import { useQuizSessionHub } from "../core";
import QuizSessionHubConnection, {
    AnswerResult,
    ParticipantJoinedEvent,
    QuestionData,
} from "@/services/signalr/hubs/quizSessionHub";
import { api } from "@/api"; // Import API utility
import { LiveAnswerSubmission } from "@/features/quizzes/api/sessionApi";
import { isLiveAnswerReady } from "@/features/quizzes/utils/liveAnswer";

interface QuizResults {
    topParticipants: {
        userId: number;
        username: string;
        score: number;
    }[];
    userRank?: number;
    userScore?: number;
    totalParticipants?: number;
}

interface UseParticipateQuizParams {
    sessionId: number | undefined;
    joinCode?: string;
    guestToken?: string;
    isGuestMode?: boolean;
}

interface ParticipantState {
    quizTitle: string;
    quizImageUrl: string;
    hostId: number;
    currentQuestion: {
        id: number;
        text: string;
        imageUrl?: string | null;
        questionType: string;
        answers: {
            id: number;
            text: string;
        }[];
        matchOptions: string[];
        timeLimit: number;
    } | null;
    /** The answer being prepared for the open question, in the shape its type takes. */
    draftAnswer: LiveAnswerSubmission | null;
    sessionState: QuizSessionState;
    hasSubmitted: boolean;
    timeRemaining: number;
    feedback: {
        isCorrect?: boolean;
        points?: number;
        basePoints?: number;
        timeBonus?: number;
        timedOut?: boolean;
        timeTaken?: number;
    } | null;
    error: string | null;
    score: number;
    questionStartTime: number | null;
    participants: ParticipantJoinedEvent[];
    quizResults: QuizResults | null;
}

// Define interface for API response participant
interface ParticipantApiResponse {
    userId: number;
    userName?: string;
    username?: string;
    score: number;
    isActive: boolean;
    joinedAt: Date | string;
    leftAt: Date | string | null;
}

export const useParticipateQuiz = ({
    sessionId,
    joinCode,
    guestToken,
    isGuestMode = false,
}: UseParticipateQuizParams) => {
    const { token, user } = useAuth();
    const effectiveToken = isGuestMode ? guestToken : token || undefined;
    const [currentParticipantUserId, setCurrentParticipantUserId] = useState<number | undefined>(user?.id);
    const userId = isGuestMode ? currentParticipantUserId : user?.id;
    const [participantState, setParticipantState] = useState<ParticipantState>({
        quizTitle: "",
        quizImageUrl: "",
        hostId: 0,
        currentQuestion: null,
        draftAnswer: null,
        sessionState: QuizSessionState.WaitingToStart,
        hasSubmitted: false,
        timeRemaining: 0,
        feedback: null,
        error: null,
        score: 0,
        questionStartTime: null,
        participants: [],
        quizResults: null,
    });
    const [isLoading, setIsLoading] = useState(true);
    const timerRef = useRef<NodeJS.Timeout | null>(null);

    // Get the hub connection
    const { connection, connectionState, connectionError } = useQuizSessionHub({
        sessionId,
        token: effectiveToken,
        includeAuthHeader: isGuestMode,
    });

    // Handle hub connection error
    useEffect(() => {
        if (connectionError) {
            // Check if the connection error suggests the session is no longer available
            if (connectionError.includes("Cannot connect") || 
                connectionError.includes("Connection closed") ||
                connectionError.includes("session not found") ||
                connectionError.includes("Cannot join this session")) {
                
                console.log("Connection error suggests session has ended:", connectionError);
                setParticipantState((prev) => ({
                    ...prev,
                    error: null,
                    sessionState: QuizSessionState.Ended
                }));
            } else {
                setParticipantState((prev) => ({
                    ...prev,
                    error: `Connection error: ${connectionError}`,
                }));
            }
            setIsLoading(false);
        }
    }, [connectionError]);

    // Debug log for session state
    useEffect(() => {
        console.log("Current session state:", participantState.sessionState);
    }, [participantState.sessionState]);

    // Clear timer on component unmount
    useEffect(() => {
        return () => {
            if (timerRef.current) {
                clearInterval(timerRef.current);
            }
        };
    }, []);

    // Handle timer and auto-submit
    useEffect(() => {
        // Only set up timer if there's an active question and we haven't submitted yet
        if (
            participantState.sessionState === QuizSessionState.Active &&
            participantState.currentQuestion &&
            !participantState.hasSubmitted &&
            participantState.timeRemaining > 0
        ) {
            // Clear any existing timer
            if (timerRef.current) {
                clearInterval(timerRef.current);
            }

            // Set up a new timer
            timerRef.current = setInterval(() => {
                setParticipantState((prev) => {
                    // If time is up, clear the timer
                    if (prev.timeRemaining <= 1) {
                        if (timerRef.current) {
                            clearInterval(timerRef.current);
                            timerRef.current = null;
                        }
                        
                        // Auto-submit a complete answer the participant prepared but did not submit
                        if (isLiveAnswerReady(prev.currentQuestion, prev.draftAnswer) && !prev.hasSubmitted) {
                            submitAnswerHandler(
                                connection,
                                connectionState,
                                sessionId,
                                prev.currentQuestion?.id,
                                prev.draftAnswer
                            );
                        } else if (!prev.hasSubmitted) {
                            // If no answer selected, just show timeout message and move to between questions
                            return {
                                ...prev,
                                hasSubmitted: true,
                                timeRemaining: 0,
                                sessionState: QuizSessionState.BetweenQuestions,
                                feedback: {
                                    isCorrect: false,
                                    points: 0,
                                    timedOut: true
                                }
                            };
                        }
                        
                        return {
                            ...prev,
                            timeRemaining: 0
                        };
                    }
                    
                    // Decrease time remaining
                    return {
                        ...prev,
                        timeRemaining: prev.timeRemaining - 1
                    };
                });
            }, 1000);
        } else if (
            (participantState.sessionState !== QuizSessionState.Active ||
            participantState.hasSubmitted ||
            participantState.timeRemaining <= 0) &&
            timerRef.current
        ) {
            // Clear timer if not in active state or already submitted
            clearInterval(timerRef.current);
            timerRef.current = null;
        }
        
        return () => {
            if (timerRef.current) {
                clearInterval(timerRef.current);
            }
        };
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [
        participantState.sessionState,
        participantState.hasSubmitted,
        participantState.currentQuestion,
        participantState.timeRemaining,
        connectionState,
        connection,
        sessionId,
        participantState.draftAnswer,
    ]);

    // Shows a question pushed by the host, or the one being played when joining late
    const showQuestion = useCallback((questionData: QuestionData) => {
        setParticipantState((prev) => ({
            ...prev,
            currentQuestion: {
                id: questionData.questionId,
                text: questionData.text,
                imageUrl: questionData.imageUrl,
                questionType: questionData.questionType,
                answers: questionData.answers,
                matchOptions: questionData.matchOptions ?? [],
                timeLimit: questionData.timeLimitSeconds || 30,
            },
            draftAnswer: null,
            hasSubmitted: false,
            feedback: null,
            timeRemaining: questionData.timeLimitSeconds || 30,
            sessionState: QuizSessionState.Active,
            questionStartTime: Date.now(),
        }));
    }, []);

    // Applies the answer result returned to the participant who answered
    const showAnswerResult = useCallback((result: AnswerResult) => {
        setParticipantState((prev) => {
            // Use server-provided time taken if available, otherwise use client-side calculation
            const timeTaken = result.timeTaken !== null
                ? result.timeTaken
                : prev.questionStartTime
                    ? (Date.now() - prev.questionStartTime) / 1000
                    : undefined;

            return {
                ...prev,
                feedback: {
                    isCorrect: result.isCorrect,
                    points: result.points,
                    basePoints: result.basePoints,
                    timeBonus: result.timeBonus,
                    timeTaken: timeTaken,
                },
                hasSubmitted: true,
                score: result.newScore,
                sessionState: QuizSessionState.BetweenQuestions,
                questionStartTime: null, // Reset question start time
            };
        });
    }, []);

    // Follows the session's realtime messages
    const setupHubHandlers = useCallback((connection: QuizSessionHubConnection) => {
        const unsubscribes = [
            connection.onSessionStateChanged((state: string, quizTitle?: string) => {
                const mappedState = Object.values(QuizSessionState).includes(state as QuizSessionState)
                    ? (state as QuizSessionState)
                    : QuizSessionState.WaitingToStart;
                setParticipantState((prev) => ({
                    ...prev,
                    sessionState: mappedState,
                    quizTitle: quizTitle || prev.quizTitle,
                }));
                setIsLoading(false);
            }),

            connection.onNewQuestion(showQuestion),

            connection.onQuizEnded((results) => {
                setParticipantState((prev) => ({
                    ...prev,
                    sessionState: QuizSessionState.Ended,
                    currentQuestion: null,
                    quizResults: results,
                }));
            }),

            connection.onScoreUpdate((data) => {
                setParticipantState((prev) => {
                    const updatedParticipants = prev.participants.map(p =>
                        p.userId === data.userId
                            ? { ...p, score: data.score }
                            : p
                    );

                    // Also update the current user's score if it's their score update
                    if (data.userId === userId) {
                        return {
                            ...prev,
                            score: data.score,
                            participants: updatedParticipants
                        };
                    }

                    return {
                        ...prev,
                        participants: updatedParticipants
                    };
                });
            }),

            connection.onParticipantJoined((data: ParticipantJoinedEvent) => {
                setParticipantState((prev) => {
                    const existingParticipants = prev.participants || [];
                    const existingIndex = existingParticipants.findIndex(
                        (p) => p.userId === data.userId
                    );
                    if (existingIndex >= 0) {
                        const updatedParticipants = [...existingParticipants];
                        updatedParticipants[existingIndex] = data;
                        return { ...prev, participants: updatedParticipants };
                    }
                    return {
                        ...prev,
                        participants: [...existingParticipants, data],
                    };
                });
            }),

            connection.onParticipantLeft((data) => {
                setParticipantState((prev) => ({
                    ...prev,
                    participants: prev.participants.filter((p) => p.userId !== data.userId),
                }));
            }),
        ];

        return () => unsubscribes.forEach((unsubscribe) => unsubscribe());
    }, [showQuestion, userId]);

    // Set up event handlers once connection is established
    useEffect(() => {
        if (connection && connectionState === HubConnectionState.Connected) {
            console.log(
                "Connection established, setting up handlers and joining session"
            );
            const cleanup = setupHubHandlers(connection);

            // Instead of waiting for individual participantJoined events, fetch all participants 
            // using a REST API call after connection is established
            const fetchParticipants = async (sessId: number) => {
                try {
                    console.log("Fetching existing participants for session:", sessId);
                    const response = await api.get(
                        `/quiz-sessions/${sessId}`,
                        isGuestMode && guestToken
                            ? { headers: { Authorization: `Bearer ${guestToken}` } }
                            : undefined
                    );
                    
                    if (response.data) {
                        // Store the host ID
                        const hostId = response.data.hostId || "";
                        
                        // Process participants if available
                        let participants: ParticipantJoinedEvent[] = [];
                        if (response.data.participants) {
                            participants = response.data.participants.map((p: ParticipantApiResponse) => ({
                                userId: p.userId,
                                username: p.username || p.userName || "",
                                score: p.score || 0,
                                isActive: p.isActive !== undefined ? p.isActive : true,
                                joinedAt: p.joinedAt,
                                leftAt: p.leftAt || null
                            }));
                        }

                        console.log("Fetched participants:", participants);
                        
                        setParticipantState(prev => ({
                            ...prev,
                            hostId: hostId,
                            participants: participants
                        }));
                    }
                } catch (error) {
                    console.error("Failed to fetch participants:", error);
                }
            };

            // Join the session
            if ((user?.id || isGuestMode) && sessionId) {
                console.log(`Joining session ${sessionId} as ${isGuestMode ? "guest" : `user ${user?.id}`}`);
                
                // Set a flag for if this is the first join (to avoid duplicate participant lists)
                let initialJoin = true;
                
                connection.joinSession(sessionId, joinCode)
                    .then((response) => {
                        console.log("Successfully joined session");
                        if (response.participant?.userId !== undefined) {
                            setCurrentParticipantUserId(response.participant.userId);
                        }

                        // A late joiner gets the question being played
                        if (response.currentQuestion) {
                            showQuestion(response.currentQuestion);
                        }
                        
                        // Only fetch participants after the initial join
                        if (initialJoin) {
                            // Add a small delay to ensure all participantJoined events from the join 
                            // have been processed before fetching the full participant list
                            setTimeout(() => {
                                fetchParticipants(sessionId);
                                initialJoin = false;
                            }, 500);
                        }
                            
                        setIsLoading(false);
                    })
                    .catch((err: Error) => {
                        console.error("Error joining session:", err);
                        
                        // Check if the error indicates the session has ended or doesn't exist
                        const errorMessage = err.message || '';
                        const cannotJoinError = errorMessage.includes("Cannot join this session");
                        
                        if (cannotJoinError) {
                            // If we can't join, assume the session has ended
                            console.log("Session appears to be ended or invalid, showing ended state");
                            setParticipantState((prev) => ({
                                ...prev,
                                error: null, // Clear error so we don't show error screen
                                sessionState: QuizSessionState.Ended
                            }));
                        } else {
                            // For other errors, show the error message
                            setParticipantState((prev) => ({
                                ...prev,
                                error:
                                    "Failed to join the quiz session: " +
                                    err.message,
                            }));
                        }
                        setIsLoading(false);
                    });
            } else {
                setParticipantState((prev) => ({
                    ...prev,
                    error: "User ID or session ID not available",
                }));
                setIsLoading(false);
            }

            // Handle connection closure
            connection.connection?.onclose((error) => {
                console.log("Connection closed", error);
                
                // If the connection is closed with a specific error about joining or the quiz is over
                if (error && (
                    String(error).includes("Cannot join") || 
                    String(error).includes("not found") ||
                    String(error).includes("quiz has ended") ||
                    String(error).includes("session closed")
                )) {
                    console.log("Connection closed with session-ended error:", error);
                    setParticipantState(prev => ({
                        ...prev,
                        error: null,
                        sessionState: QuizSessionState.Ended
                    }));
                }
            });

            return cleanup;
        }
    }, [connection, connectionState, sessionId, joinCode, user?.id, isGuestMode, guestToken, setupHubHandlers, showQuestion]);

    // Handle selecting the answer of a single-choice or true/false question
    const selectAnswer = useCallback(
        (answerId: number) => {
            if (participantState.hasSubmitted) return;

            setParticipantState((prev) => ({
                ...prev,
                draftAnswer: { answerId },
            }));
        },
        [participantState.hasSubmitted]
    );

    // Handle preparing the answer of any question type
    const updateDraftAnswer = useCallback(
        (draftAnswer: LiveAnswerSubmission) => {
            if (participantState.hasSubmitted) return;

            setParticipantState((prev) => ({
                ...prev,
                draftAnswer,
            }));
        },
        [participantState.hasSubmitted]
    );

    // Helper function for submitting answer (used by both manual and auto-submit)
    const submitAnswerHandler = useCallback(
        (
            conn: QuizSessionHubConnection | null,
            connState: HubConnectionState,
            sessId: number | undefined,
            questionId: number | undefined,
            submission: LiveAnswerSubmission | null
        ) => {
            if (
                !conn ||
                connState !== HubConnectionState.Connected ||
                !submission ||
                !questionId ||
                !sessId
            ) {
                return;
            }

            // Calculate time taken before updating state
            setParticipantState((prev) => {
                const timeTaken = prev.questionStartTime ?
                    Math.round((Date.now() - prev.questionStartTime) / 1000) : // convert to seconds
                    undefined;

                conn.submitAnswer(sessId, questionId, submission, timeTaken)
                    .then(showAnswerResult)
                    .catch((err: Error) => {
                        console.error("Error submitting answer:", err);
                        setParticipantState((prev) => ({
                            ...prev,
                            error: "Failed to submit answer: " + err.message,
                            hasSubmitted: false,
                        }));
                    });

                return {
                    ...prev,
                    hasSubmitted: true,
                };
            });
        },
        [showAnswerResult]
    );

    // Handle submitting an answer
    const submitAnswer = useCallback(() => {
        if (
            !connection ||
            connectionState !== HubConnectionState.Connected ||
            !isLiveAnswerReady(participantState.currentQuestion, participantState.draftAnswer) ||
            !participantState.currentQuestion ||
            participantState.hasSubmitted
        ) {
            return;
        }

        submitAnswerHandler(
            connection,
            connectionState,
            sessionId,
            participantState.currentQuestion.id,
            participantState.draftAnswer
        );
    }, [
        connection,
        connectionState,
        sessionId,
        participantState.draftAnswer,
        participantState.currentQuestion,
        participantState.hasSubmitted,
        submitAnswerHandler
    ]);

    return {
        quizTitle: participantState.quizTitle,
        quizImageUrl: participantState.quizImageUrl,
        currentQuestion: participantState.currentQuestion,
        selectedAnswerId: participantState.draftAnswer?.answerId ?? null,
        draftAnswer: participantState.draftAnswer,
        sessionState: participantState.sessionState,
        hasSubmitted: participantState.hasSubmitted,
        timeRemaining: participantState.timeRemaining,
        feedback: participantState.feedback,
        error: participantState.error || connectionError,
        isLoading,
        connectionState,
        selectAnswer,
        updateDraftAnswer,
        submitAnswer,
        score: participantState.score,
        participants: participantState.participants,
        quizResults: participantState.quizResults,
        hostId: participantState.hostId,
    };
}; 