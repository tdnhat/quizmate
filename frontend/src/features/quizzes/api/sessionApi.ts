import { api } from "@/api";
import { AxiosError } from "axios";

// Session interfaces
export interface SessionInfo {
    id: number;
    hostId: number;
    hostName: string;
    quizId: number;
    quizTitle: string;
    status: string;
}

export interface SessionDetails {
    id: number;
    joinCode: string;
    status: string;
    hostId: number;
    quizId: number;
}

// =========================================
// Session Participant APIs
// =========================================

/**
 * Get quiz session information by join code
 */
export const getSessionByJoinCode = async (
    joinCode: string,
    token?: string
): Promise<SessionInfo> => {
    try {
        if (!token) {
            throw new Error("Authentication required to join a quiz session");
        }

        const response = await api.get(`/quiz-sessions/by-join-code/${joinCode}`);
        return response.data;
    } catch (error) {
        const axiosError = error as AxiosError;

        if (axiosError.response?.status === 401) {
            console.error("Authentication failed:", axiosError);
            throw new Error("You must be logged in to join a quiz session");
        }

        if (axiosError.response?.status === 404) {
            console.error("Session not found:", axiosError);
            throw new Error("Quiz session not found with this join code");
        }

        console.error("Failed to get session by join code:", axiosError);
        throw new Error("Unable to join quiz session. Please try again later.");
    }
};

// =========================================
// Session Host APIs
// =========================================

/**
 * Creates a new quiz session in the backend
 */
export const createQuizSession = async (quizId: number): Promise<number> => {
    try {
        const response = await api.post<number>("/quiz-sessions", { quizId });
        return response.data;
    } catch (error) {
        console.error("Failed to create quiz session:", error);
        throw new Error("Failed to create quiz session");
    }
};

/**
 * Gets session details including join code
 */
export const getSessionDetails = async (sessionId: number): Promise<SessionDetails> => {
    try {
        const response = await api.get(`/quiz-sessions/${sessionId}`);
        return response.data;
    } catch (error) {
        console.error("Failed to get session details:", error);
        throw new Error("Failed to get session details");
    }
}; 
// =========================================
// Live session APIs
// =========================================
// Each change is a REST request carrying the caller's realtime connection (Ws-Connection-Id header);
// the server pushes the result to the session's connections.

export interface LiveParticipant {
    userId: number;
    username: string;
    score: number;
    isActive: boolean;
    joinedAt: string;
}

export interface LiveQuestion {
    questionIndex: number;
    questionId: number;
    text: string;
    questionType: string;
    imageUrl?: string;
    answers: { id: number; text: string }[];
}

export interface JoinQuizSessionResponse {
    participant: LiveParticipant;
    /** The question being played, for a late joiner. */
    currentQuestion: LiveQuestion | null;
}

export interface AnswerResultResponse {
    isCorrect: boolean;
    points: number;
    basePoints: number;
    timeBonus: number;
    timeTaken: number | null;
    newScore: number;
}

/** The ProblemDetails `detail` of a failed request, so callers can show the server's reason. */
const toLiveSessionError = (error: unknown, fallback: string): Error => {
    const axiosError = error as AxiosError<{ detail?: string; title?: string }>;
    const detail = axiosError.response?.data?.detail ?? axiosError.response?.data?.title;
    return new Error(detail || fallback);
};

const postLive = async <T>(
    url: string,
    headers: Record<string, string>,
    body: unknown,
    fallback: string
): Promise<T> => {
    try {
        const response = await api.post<T>(url, body ?? {}, { headers });
        return response.data;
    } catch (error) {
        throw toLiveSessionError(error, fallback);
    }
};

export const joinQuizSession = (
    sessionId: number,
    headers: Record<string, string>,
    joinCode?: string
) =>
    postLive<JoinQuizSessionResponse>(
        `/quiz-sessions/${sessionId}/join`,
        headers,
        { joinCode: joinCode ?? null },
        "Failed to join the quiz session"
    );

export const startQuizSession = (sessionId: number, headers: Record<string, string>) =>
    postLive<void>(`/quiz-sessions/${sessionId}/start`, headers, null, "Failed to start session");

export const nextQuizSessionQuestion = (sessionId: number, headers: Record<string, string>) =>
    postLive<void>(`/quiz-sessions/${sessionId}/advance-question`, headers, null, "Failed to advance to next question");

export const endLiveQuizSession = (sessionId: number, headers: Record<string, string>) =>
    postLive<void>(`/quiz-sessions/${sessionId}/end`, headers, null, "Failed to end session");

export const submitQuizSessionAnswer = (
    sessionId: number,
    headers: Record<string, string>,
    questionId: number,
    answerId: number,
    timeTaken?: number
) =>
    postLive<AnswerResultResponse>(
        `/quiz-sessions/${sessionId}/answers`,
        headers,
        { questionId, answerId, timeTaken: timeTaken ?? null },
        "Failed to submit answer"
    );
