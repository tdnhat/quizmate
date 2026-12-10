import { useParams, Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { getQuizForEdit } from "@/api/quiz";
import { QuizStudioLayout } from "@/features/quizzes/components/quiz-studio/QuizStudioLayout";
import DotLoader from "@/components/shared/components/loaders/DotLoader";
import { Button } from "@/components/ui/button";

const EditQuizPage = () => {
    const { id } = useParams<{ id: string }>();

    const {
        data: quiz,
        isLoading,
        isFetching,
        isFetchedAfterMount,
        error,
    } = useQuery({
        queryKey: ["quiz-manage", id],
        queryFn: () => getQuizForEdit(id!),
        enabled: !!id,
        // Studio owns the draft after the initial load.
        refetchOnWindowFocus: false,
        refetchOnReconnect: false,
    });

    if (isLoading || (isFetching && !isFetchedAfterMount)) {
        return (
            <div className="flex h-96 items-center justify-center">
                <DotLoader />
            </div>
        );
    }

    if (error || !quiz) {
        return (
            <div className="container mx-auto max-w-xl py-16 text-center space-y-4">
                <h2 className="text-xl font-semibold text-slate-800">
                    Unable to load quiz for editing
                </h2>
                <p className="text-sm text-slate-500">
                    {error instanceof Error
                        ? error.message
                        : "You may not have permission to edit this quiz."}
                </p>
                <Button asChild variant="outline">
                    <Link to="/library">Back to Library</Link>
                </Button>
            </div>
        );
    }

    return (
        <div className="container mx-auto max-w-6xl py-4">
            <QuizStudioLayout key={quiz.id} mode="edit" initialQuiz={quiz} />
        </div>
    );
};

export default EditQuizPage;
