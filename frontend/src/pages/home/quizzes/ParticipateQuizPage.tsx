import { parseEntityId } from "@/utils/entity-id";
import { Navigate, useLocation, useParams } from "react-router-dom";
import { useAuth } from "@/features/auth/hooks/useAuth";
import { useParticipateQuiz } from "@/features/quizzes/hooks";
import { getGuestSession } from "@/features/quizzes/utils/guestSessionStorage";
import { HubConnectionState } from "@microsoft/signalr";
import { QuizSessionState } from "../../../features/quizzes/types/quizSession";
import {
    ParticipantLayout,
    LoadingState,
    ErrorState,
    WaitingToStartState,
    ActiveQuestionState,
    EndedState,
} from "@/features/quizzes/components/participant";
import { ParticipantQuestionTransition } from "@/features/quizzes/components/participant/ParticipantQuestionTransition";

export const ParticipateQuizPage = () => {
    const location = useLocation();
    const { isAuthenticated, isLoading: isAuthLoading } = useAuth();
    const sessionId = parseEntityId(useParams<"sessionId">().sessionId);
    const guestSession = !isAuthenticated && sessionId !== undefined ? getGuestSession(sessionId) : null;
    const isGuestMode = !isAuthenticated && Boolean(guestSession);
    const joinCode: string | undefined = location.state?.joinCode ?? guestSession?.joinCode;
    const {
        quizTitle,
        currentQuestion,
        selectedAnswerId,
        draftAnswer,
        sessionState,
        hasSubmitted,
        timeRemaining,
        feedback,
        error,
        isLoading,
        connectionState,
        updateDraftAnswer,
        submitAnswer,
        score,
        participants,
        hostId,
    } = useParticipateQuiz({
        sessionId,
        joinCode,
        guestToken: guestSession?.token,
        isGuestMode,
    });

    if (isAuthLoading) {
        return <LoadingState message="Đang kiểm tra đăng nhập..." />;
    }

    if (!isAuthenticated && !guestSession) {
        if (joinCode) {
            return <Navigate to={`/join/${encodeURIComponent(joinCode)}`} replace />;
        }
        return (
            <Navigate
                to={`/login?returnUrl=${encodeURIComponent(location.pathname)}`}
                replace
            />
        );
    }

    if (sessionId === undefined) {
        return <ErrorState error="Không tìm thấy phiên quiz." />;
    }

    const showWaitingToStart = sessionState === QuizSessionState.WaitingToStart;
    const showBetweenQuestions =
        sessionState === QuizSessionState.BetweenQuestions;
    const showEnded = sessionState === QuizSessionState.Ended;

    // Show loading state - but only if not ended
    if (isLoading && !showEnded) {
        return <LoadingState />;
    }

    // Show connection error - but only if not ended
    if (error && !showEnded) {
        return <ErrorState error={error} />;
    }

    // Show reconnecting state - but only if not ended
    if (connectionState === HubConnectionState.Reconnecting && !showEnded) {
        return <LoadingState message="Đang kết nối lại vào phòng..." />;
    }

    // Wrap the content in the participant layout
    return (
        <ParticipantLayout>
            {/* Waiting to start */}
            {showWaitingToStart && (
                <WaitingToStartState
                    quizTitle={quizTitle}
                    participants={participants || []}
                    hostId={hostId}
                />
            )}

            {/* Between questions */}
            {showBetweenQuestions && (
                <ParticipantQuestionTransition
                    quizTitle={quizTitle}
                    score={score}
                    currentQuestion={currentQuestion}
                    selectedAnswerId={selectedAnswerId}
                    feedback={feedback}
                    participants={participants || []}
                    hostId={hostId}
                />
            )}

            {/* Session ended */}
            {showEnded && (
                <EndedState
                    quizTitle={quizTitle}
                    score={score}
                    participants={participants || []}
                    hostId={hostId}
                />
            )}

            {/* Active question */}
            {!showWaitingToStart && !showBetweenQuestions && !showEnded && (
                <ActiveQuestionState
                    quizTitle={quizTitle}
                    score={score}
                    currentQuestion={currentQuestion}
                    draftAnswer={draftAnswer}
                    hasSubmitted={hasSubmitted}
                    timeRemaining={timeRemaining}
                    onChangeAnswer={updateDraftAnswer}
                    onSubmitAnswer={submitAnswer}
                />
            )}
        </ParticipantLayout>
    );
};
