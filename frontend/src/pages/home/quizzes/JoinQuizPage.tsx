import { useNavigate, useParams } from "react-router-dom";
import { useAuth } from "@/features/auth/hooks/useAuth";
import { useJoinQuiz } from "@/features/quizzes/hooks";
import {
    JoinQuizLayout,
    JoinQuizCard,
    AuthRequired,
    SessionInfo,
    LoadingState,
    ErrorState,
} from "@/features/quizzes/components/join";

export const JoinQuizPage = () => {
    const { joinCode } = useParams<{ joinCode: string }>();
    const navigate = useNavigate();
    const { isAuthenticated } = useAuth();
    const { sessionInfo, isLoading, error, handleJoin } = useJoinQuiz({
        joinCode,
    });

    const onJoinClick = () => {
        handleJoin(navigate);
    };

    if (isLoading) {
        return (
            <JoinQuizLayout>
                <LoadingState />
            </JoinQuizLayout>
        );
    }

    if (error && isAuthenticated) {
        return (
            <JoinQuizLayout>
                <ErrorState error={error} />
            </JoinQuizLayout>
        );
    }

    return (
        <JoinQuizLayout>
            <JoinQuizCard
                title="Tham gia phiên Quiz"
                sessionInfo={sessionInfo}
                buttonText={isAuthenticated ? "Vào phòng" : "Đăng nhập để vào phòng"}
                onButtonClick={onJoinClick}
            >
                {!isAuthenticated ? (
                    <AuthRequired joinCode={joinCode} />
                ) : sessionInfo ? (
                    <SessionInfo sessionInfo={sessionInfo} />
                ) : error ? (
                    <ErrorState error={error} isFullPage={false} />
                ) : (
                    <div className="text-center">
                        <p>
                            Thông tin phòng sẽ hiển thị ngay khi bạn đăng nhập.
                        </p>
                    </div>
                )}
            </JoinQuizCard>
        </JoinQuizLayout>
    );
};
