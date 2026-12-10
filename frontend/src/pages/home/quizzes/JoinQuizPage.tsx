import { useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useAuth } from "@/features/auth/hooks/useAuth";
import { useJoinQuiz } from "@/features/quizzes/hooks";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
    JoinQuizLayout,
    JoinQuizCard,
    SessionInfo,
    LoadingState,
    ErrorState,
} from "@/features/quizzes/components/join";

const MAX_GUEST_NAME_LENGTH = 50;

export const JoinQuizPage = () => {
    const { joinCode } = useParams<{ joinCode: string }>();
    const navigate = useNavigate();
    const { isAuthenticated } = useAuth();
    const [displayName, setDisplayName] = useState("");
    const {
        sessionInfo,
        isLoading,
        isJoiningGuest,
        error,
        guestError,
        handleJoin,
        handleJoinAsGuest,
    } = useJoinQuiz({
        joinCode,
    });

    const onJoinClick = () => {
        if (isAuthenticated) {
            handleJoin(navigate);
            return;
        }
        handleJoinAsGuest(displayName, navigate);
    };

    const onLoginClick = () => {
        navigate(`/login?returnUrl=${encodeURIComponent(`/join/${joinCode}`)}`);
    };

    if (isLoading) {
        return (
            <JoinQuizLayout>
                <LoadingState />
            </JoinQuizLayout>
        );
    }

    if (error) {
        return (
            <JoinQuizLayout>
                <ErrorState error={error} />
            </JoinQuizLayout>
        );
    }

    const trimmedName = displayName.trim();

    return (
        <JoinQuizLayout>
            <JoinQuizCard
                title="Tham gia phiên Quiz"
                sessionInfo={sessionInfo}
                buttonText={
                    isAuthenticated
                        ? "Vào phòng"
                        : isJoiningGuest
                            ? "Đang vào phòng..."
                            : "Tham gia ẩn danh"
                }
                buttonDisabled={!isAuthenticated && (!trimmedName || isJoiningGuest)}
                onButtonClick={onJoinClick}
                secondaryAction={
                    !isAuthenticated ? (
                        <Button
                            type="button"
                            variant="ghost"
                            className="w-full text-sm text-muted-foreground hover:text-cyan-700"
                            onClick={onLoginClick}
                        >
                            Đăng nhập để lưu kết quả
                        </Button>
                    ) : undefined
                }
            >
                {sessionInfo && <SessionInfo sessionInfo={sessionInfo} />}

                {!isAuthenticated && sessionInfo && (
                    <div className="space-y-2">
                        <label
                            htmlFor="guest-display-name"
                            className="block text-sm font-medium text-foreground"
                        >
                            Tên hiển thị của bạn
                        </label>
                        <Input
                            id="guest-display-name"
                            type="text"
                            maxLength={MAX_GUEST_NAME_LENGTH}
                            placeholder="Nhập tên để hiển thị trong phòng..."
                            value={displayName}
                            onChange={(e) => setDisplayName(e.target.value)}
                            onKeyDown={(e) => {
                                if (e.key === "Enter" && trimmedName && !isJoiningGuest) {
                                    onJoinClick();
                                }
                            }}
                        />
                        {guestError && (
                            <p className="text-sm text-destructive">{guestError}</p>
                        )}
                    </div>
                )}
            </JoinQuizCard>
        </JoinQuizLayout>
    );
};
