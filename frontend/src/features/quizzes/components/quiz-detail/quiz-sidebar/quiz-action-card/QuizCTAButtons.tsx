import { Button } from "@/components/ui/button";
import { ChevronRight, Pencil } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useTakeQuiz } from "@/features/quizzes/hooks/useTakeQuiz";
import { useAuth } from "@/features/auth/hooks/useAuth";

const QuizCTAButtons = () => {
    const { quiz } = useTakeQuiz();
    const { user } = useAuth();
    const navigate = useNavigate();

    if (!quiz) {
        return null;
    }

    const canEdit =
        !!user &&
        (user.id === quiz.owner?.id || user.role?.toLowerCase() === "admin");

    const handleHostQuiz = () => {
        navigate(`/quizzes/id/${quiz.id}/host`, {
            state: {
                quiz,
            },
        });
    };

    const handleTakeQuiz = () => {
        navigate(`/quizzes/id/${quiz.id}/take`, {
            state: { quiz },
        });
    };

    return (
        <>
            {quiz.status !== "Draft" && quiz.status !== "Archived" && (
                <Button
                    className="w-full text-lg py-6 bg-cyan-600 text-white cursor-pointer hover:shadow hover:bg-cyan-700 transition-colors"
                    size="lg"
                    onClick={handleHostQuiz}
                >
                    Host Quiz
                    <ChevronRight className="ml-2 h-5 w-5" />
                </Button>
            )}
            <Button
                className="w-full text-lg py-6 cursor-pointer border border-gray-200 hover:shadow transition-colors"
                size="lg"
                variant="outline"
                onClick={handleTakeQuiz}
            >
                Exam Mode
                <ChevronRight className="ml-2 h-5 w-5" />
            </Button>
            {canEdit && (
                <Button
                    className="w-full cursor-pointer"
                    variant="secondary"
                    onClick={() => navigate(`/quizzes/${quiz.id}/edit`)}
                >
                    <Pencil className="mr-2 h-4 w-4" />
                    Edit in Studio
                </Button>
            )}
        </>
    );
};

export default QuizCTAButtons;
