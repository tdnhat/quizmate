import { useLocation } from "react-router-dom";
import { QuizStudioLayout } from "@/features/quizzes/components/quiz-studio/QuizStudioLayout";
import { GeneratedQuizPayload } from "@/features/quizzes/components/quiz-studio/useQuizStudio";
import { QuizFormValues } from "@/features/quizzes/schemas/quizFormSchema";

const CreateQuizPage = () => {
    const location = useLocation();
    const state = location.state as
        | {
              initialValues?: Partial<QuizFormValues>;
              generatedQuiz?: GeneratedQuizPayload;
          }
        | undefined;

    return (
        <div className="container mx-auto max-w-6xl py-4">
            <QuizStudioLayout
                mode="create"
                initialFormValues={state?.initialValues}
                generatedQuiz={state?.generatedQuiz}
            />
        </div>
    );
};

export default CreateQuizPage;
