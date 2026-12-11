import { useState, useEffect } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { 
    createQuizSession, 
    getSessionDetails
} from "../../api/sessionApi";
import { useAuth } from "@/features/auth/hooks/useAuth";
import { Quiz } from "@/types/quiz";

// =============================================
// Types for hook params and results
// =============================================

interface UseSessionDetailsParams {
    sessionId: number;
}

interface UseSessionDetailsResult {
    joinCode: string;
    isLoading: boolean;
    error: string | null;
}

interface UseQuizSessionParams {
    quiz: Quiz;
}

interface UseQuizSessionResult {
    sessionId: number;
    hostId: number;
    isLoading: boolean;
    error: string | null;
}

// =============================================
// Host Session Hooks
// =============================================

/**
 * React Query mutation hook for creating a quiz session
 */
export const useCreateQuizSession = () => {
    return useMutation({
        mutationFn: (quizId: number) => createQuizSession(quizId)
    });
};

/**
 * Hook to handle quiz session creation
 * This is a wrapper around useCreateQuizSession that manages state for components
 */
export const useQuizSession = ({
    quiz,
}: UseQuizSessionParams): UseQuizSessionResult => {
    const { token } = useAuth();
    const [sessionId, setSessionId] = useState(0);
    const [hostId, setHostId] = useState(0);
    const [error, setError] = useState<string | null>(null);
    const { mutate, isPending: isLoading } = useCreateQuizSession();

    useEffect(() => {
        if (!token || !quiz) return;

        setError(null);
        mutate(quiz.id, {
            onSuccess: (createdSessionId) => {
                console.log("Session created with ID:", createdSessionId);
                setSessionId(createdSessionId);
                setHostId(quiz.owner?.id ?? 0);
            },
            onError: (err) => {
                console.error("Failed to create session:", err);
                setError("Failed to create quiz session. Please try again.");
            }
        });
    }, [quiz, token, mutate]);

    return {
        sessionId,
        hostId,
        isLoading,
        error,
    };
};

/**
 * React Query hook for fetching session details
 */
export const useSessionDetailsQuery = (sessionId: number) => {
    return useQuery({
        queryKey: ['sessionDetails', sessionId],
        queryFn: () => getSessionDetails(sessionId),
        enabled: !!sessionId
    });
};

/**
 * Hook to fetch session details including join code
 * This is a wrapper around useSessionDetailsQuery that formats the data for components
 */
export const useSessionDetails = ({
    sessionId,
}: UseSessionDetailsParams): UseSessionDetailsResult => {
    const { data, isLoading, error } = useSessionDetailsQuery(sessionId);
    
    // Return formatted data for backward compatibility
    return {
        joinCode: data?.joinCode || "",
        isLoading,
        error: error ? (error as Error).message : null,
    };
};
