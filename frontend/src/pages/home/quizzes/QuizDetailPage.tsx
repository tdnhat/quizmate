import { useAuth } from "@/features/auth/hooks/useAuth";
import { getQuizById } from "@/api/quiz";
import { parseEntityId } from "@/utils/entity-id";
import QuizDetailContainer from "@/features/quizzes/components/quiz-detail/QuizDetailContainer";
import QuizDetailSkeleton from "@/features/quizzes/components/quiz-detail/QuizDetailSkeleton";
import { TakeQuizProvider } from "@/features/quizzes/contexts/TakeQuizContext";
import { useQuery } from "@tanstack/react-query";
import { useParams } from "react-router-dom";

const QuizDetailPage = () => {
    const quizId = parseEntityId(useParams<"quizId">().quizId);
    const { user } = useAuth();

    const {
        data: quiz,
        isLoading,
        error,
    } = useQuery({
        queryKey: ["quiz", quizId, user?.id],
        queryFn: async () => {
            await new Promise((resolve) => setTimeout(resolve, 300));
            return getQuizById(quizId!);
        },
        enabled: !!quizId,
    });

    if (isLoading) {
        return <QuizDetailSkeleton />;
    }

    if (error) {
        return <div>Error fetching quiz</div>;
    }

    if (!quiz) {
        return <div>Quiz not found</div>;
    }


    return (
        <div className="container mx-auto p-4 max-w-6xl">
            <TakeQuizProvider key={`${quiz.id}:${quiz.publishedId}`} quiz={quiz}>
                <QuizDetailContainer />
            </TakeQuizProvider>
        </div>
    );
};

export default QuizDetailPage;
