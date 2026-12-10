import { useState, useEffect } from "react";
import type { NavigateFunction } from "react-router-dom";
import { useAuth } from "@/features/auth/hooks/useAuth";
import { createGuestSessionToken, SessionInfo } from "../../api/sessionApi";
import { saveGuestSession } from "../../utils/guestSessionStorage";
import { useSessionByJoinCode } from "./useSessionByJoinCode";

interface UseJoinQuizParams {
    joinCode: string | undefined;
}

interface UseJoinQuizResult {
    sessionInfo: SessionInfo | null;
    isLoading: boolean;
    isJoiningGuest: boolean;
    error: string | null;
    guestError: string | null;
    handleJoin: (navigate: NavigateFunction) => void;
    handleJoinAsGuest: (displayName: string, navigate: NavigateFunction) => Promise<void>;
}

/**
 * Hook to handle the join quiz functionality
 */
export const useJoinQuiz = ({
    joinCode,
}: UseJoinQuizParams): UseJoinQuizResult => {
    const { isAuthenticated, user } = useAuth();
    const [sessionInfo, setSessionInfo] = useState<SessionInfo | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [guestError, setGuestError] = useState<string | null>(null);
    const [isJoiningGuest, setIsJoiningGuest] = useState(false);

    // Use the Query hook to fetch session data
    const { 
        data: sessionData, 
        isLoading: isQueryLoading, 
        error: queryError 
    } = useSessionByJoinCode(joinCode || "");

    // Update state when session data changes
    useEffect(() => {
        if (sessionData) {
            setSessionInfo(sessionData);
        } else {
            setSessionInfo(null);
        }
    }, [sessionData, joinCode]);

    // Update error state when query error changes
    useEffect(() => {
        if (queryError) {
            setSessionInfo(null);
            setError((queryError as Error).message || "Không thể tải thông tin phiên quiz.");
        } else if (!joinCode) {
            setError("Không có mã phòng hợp lệ.");
        } else {
            setError(null);
        }
    }, [queryError, joinCode]);

    // Handle joining the quiz
    const handleJoin = (navigate: NavigateFunction) => {
        if (!isAuthenticated) {
            // Redirect to login with return URL
            navigate(
                `/login?returnUrl=${encodeURIComponent(`/join/${joinCode}`)}`
            );
            return;
        }

        // If we have session info and are authenticated, navigate to participate
        if (sessionInfo && user) {
            navigate(`/quizzes/participate/${sessionInfo.id}`, { state: { joinCode } });
        }
    };

    const handleJoinAsGuest = async (displayName: string, navigate: NavigateFunction) => {
        if (!sessionInfo || !joinCode) {
            setGuestError("Không tìm thấy thông tin phòng.");
            return;
        }

        const trimmedName = displayName.trim();
        if (!trimmedName) {
            setGuestError("Vui lòng nhập tên hiển thị của bạn.");
            return;
        }

        setGuestError(null);
        setIsJoiningGuest(true);
        try {
            const guestToken = await createGuestSessionToken(sessionInfo.id, joinCode, trimmedName);
            saveGuestSession({
                sessionId: guestToken.sessionId,
                joinCode,
                guestId: guestToken.guestId,
                displayName: guestToken.displayName,
                token: guestToken.token,
                expiresAt: guestToken.expiresAt,
            });
            navigate(`/quizzes/participate/${sessionInfo.id}`, { state: { joinCode } });
        } catch (err) {
            setGuestError((err as Error).message || "Không thể tham gia phiên quiz ẩn danh.");
        } finally {
            setIsJoiningGuest(false);
        }
    };

    return {
        sessionInfo,
        isLoading: isQueryLoading,
        isJoiningGuest,
        error,
        guestError,
        handleJoin,
        handleJoinAsGuest,
    };
}; 