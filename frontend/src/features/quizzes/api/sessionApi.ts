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
    joinCode: string
): Promise<SessionInfo> => {
    try {
        const response = await api.get(`/quiz-sessions/by-join-code/${joinCode}`);
        return response.data;
    } catch (error) {
        if (error instanceof Error && !(error as AxiosError).isAxiosError) {
            throw error;
        }

        const axiosError = error as AxiosError<{ detail?: string; title?: string }>;
        const status = axiosError.response?.status;

        if (status === 404) {
            throw new Error("Mã phòng không đúng hoặc phiên quiz không tồn tại.");
        }

        if (status === 400) {
            throw new Error("Phiên quiz này đã đóng hoặc không còn nhận học sinh.");
        }

        throw new Error("Không thể tải thông tin phòng. Vui lòng kiểm tra mạng và thử lại.");
    }
};

export interface CreateGuestSessionTokenResponse {
    sessionId: number;
    guestId: string;
    displayName: string;
    token: string;
    expiresAt: string;
}

export const createGuestSessionToken = async (
    sessionId: number,
    joinCode: string,
    displayName: string
): Promise<CreateGuestSessionTokenResponse> => {
    try {
        const response = await api.post<CreateGuestSessionTokenResponse>(
            `/quiz-sessions/${sessionId}/guest-tokens`,
            { joinCode, displayName }
        );
        return response.data;
    } catch (error) {
        const axiosError = error as AxiosError<{ detail?: string; title?: string }>;
        const status = axiosError.response?.status;
        if (status === 404) {
            throw new Error("Mã phòng không đúng hoặc phiên quiz không tồn tại.");
        }
        if (status === 409) {
            throw new Error("Phiên quiz này đã đóng hoặc không còn nhận học sinh.");
        }
        if (status === 400) {
            throw new Error(axiosError.response?.data?.detail || "Tên hiển thị không hợp lệ.");
        }
        throw new Error("Không thể tham gia phiên quiz ẩn danh. Vui lòng thử lại.");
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
export const getSessionDetails = async (
    sessionId: number,
    headers?: Record<string, string>
): Promise<SessionDetails> => {
    try {
        const response = await api.get(`/quiz-sessions/${sessionId}`, headers ? { headers } : undefined);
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
    participantId?: number;
    userId: number;
    username: string;
    score: number;
    isActive: boolean;
    isGuest?: boolean;
    joinedAt: string;
}

export interface LiveQuestion {
    questionIndex: number;
    questionId: number;
    text: string;
    /** SingleChoice, TrueFalse, MultipleChoice, FillInTheBlank, Matching or Ordering. */
    questionType: string;
    contentFormat: string;
    imageUrl?: string | null;
    audioUrl?: string | null;
    /** Seconds to answer: the question's own limit, else the session default. */
    timeLimitSeconds: number;
    /** Empty for FillInTheBlank; shuffled for Ordering. */
    answers: { id: number; text: string }[];
    /** Right-hand texts of a Matching question, shuffled; empty for other types. */
    matchOptions: string[];
}

/** One answer to the open question: the field that matches its type, as for a solo attempt. */
export interface LiveAnswerSubmission {
    answerId?: number;
    selectedAnswerIds?: number[];
    textAnswer?: string;
    matchingPairs?: { answerId: number; matchedText: string }[];
    orderedAnswerIds?: number[];
}

export interface JoinQuizSessionResponse {
    participant: LiveParticipant;
    /** The question being played, for a late joiner. */
    currentQuestion: LiveQuestion | null;
}

/** Points can be fractional: partial credit is kept to two decimals. */
export interface AnswerResultResponse {
    /** True only for a fully correct answer; a partial-credit answer is not correct but can earn points. */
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

export interface HostedQuizSession {
    id: number;
    quizId: number;
    quizTitle: string;
    joinCode: string;
    status: string;
    createdAt: string;
    startedAt: string | null;
    endedAt: string | null;
    participantCount: number;
}

export interface QuizSessionWrongAnswer {
    answerId: number;
    index: number;
    text: string;
    selectionCount: number;
}

export interface QuizSessionAnswerBreakdown {
    answerId: number;
    index: number;
    text: string;
    isCorrect: boolean;
    selectionCount: number;
}

export interface QuizSessionQuestionReport {
    questionId: number;
    index: number;
    text: string;
    questionType: string;
    /** False for FillInTheBlank, Matching and Ordering: their answers carry no selection counts. */
    hasAnswerBreakdown: boolean;
    correctCount: number;
    incorrectCount: number;
    unansweredCount: number;
    mostCommonWrongAnswer: QuizSessionWrongAnswer | null;
    answers: QuizSessionAnswerBreakdown[];
}

export interface QuizSessionReport {
    sessionId: number;
    quizId: number;
    publishedId: number;
    quizTitle: string;
    status: string;
    startedAt: string | null;
    completedAt: string | null;
    totalParticipants: number;
    completedParticipants: number;
    totalQuestionCount: number;
    openedQuestionCount: number;
    questions: QuizSessionQuestionReport[];
}

export const getMyHostedSessions = async (): Promise<HostedQuizSession[]> => {
    try {
        const response = await api.get<HostedQuizSession[]>("/quiz-sessions/mine");
        return response.data;
    } catch (error) {
        throw toLiveSessionError(error, "Không thể tải danh sách phiên đã tổ chức.");
    }
};

export const getSessionReport = async (sessionId: number): Promise<QuizSessionReport> => {
    try {
        const response = await api.get<QuizSessionReport>(`/quiz-sessions/${sessionId}/report`);
        return response.data;
    } catch (error) {
        const axiosError = error as AxiosError<{ detail?: string; title?: string }>;
        if (axiosError.response?.status === 403) {
            throw new Error("Chỉ giáo viên tổ chức phiên mới có quyền xem báo cáo chi tiết.");
        }
        if (axiosError.response?.status === 404) {
            throw new Error("Không tìm thấy phiên quiz này.");
        }
        throw toLiveSessionError(error, "Không thể tải báo cáo phiên quiz.");
    }
};

export const submitQuizSessionAnswer = (
    sessionId: number,
    headers: Record<string, string>,
    questionId: number,
    submission: LiveAnswerSubmission,
    timeTaken?: number
) =>
    postLive<AnswerResultResponse>(
        `/quiz-sessions/${sessionId}/answers`,
        headers,
        { questionId, ...submission, timeTaken: timeTaken ?? null },
        "Failed to submit answer"
    );
