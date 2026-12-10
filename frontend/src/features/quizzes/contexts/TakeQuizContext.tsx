import { submitQuizResults } from "@/api/quiz";
import { TakeQuizQuestion, Quiz, QuizResultPayload } from "@/types/quiz";
import { useMutation } from "@tanstack/react-query";
import { createContext, ReactNode, useState } from "react";

type QuizAnswer = {
    questionId: number;
    selectedOptionId: number;
};

type SubmitQuizResponse = {
    id: number;
};

type QuizContextType = {
    quiz: Quiz;
    currentQuestionIndex: number;
    answers: QuizAnswer[];
    timeRemaining: number;
    quizCompleted: boolean;
    flaggedQuestions: number[];
    isSubmitting: boolean;
    navigateToQuestion: (index: number) => void;
    goToNextQuestion: () => void;
    goToPreviousQuestion: () => void;
    updateTimeRemaining: (seconds: number) => void;
    submitAnswer: (questionId: number, selectedOptionId: number) => void;
    submitQuiz: () => Promise<number>;
    isQuestionAnswered: (questionId: number) => boolean;
    getSelectedOptionId: (questionId: number) => number | undefined;
    getCurrentQuestion: () => TakeQuizQuestion | undefined;
    getAnsweredQuestionsCount: () => number;
    toggleQuestionFlag: (questionId: number) => void;
    isQuestionFlagged: (questionId: number) => boolean;
};

const TakeQuizContext = createContext<QuizContextType | undefined>(undefined);

interface TakeQuizProviderProps {
    children: ReactNode;
    quiz: Quiz;
}

export const TakeQuizProvider = ({ children, quiz: initialQuiz }: TakeQuizProviderProps) => {
    const [quiz] = useState(initialQuiz);
    const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
    const [answers, setAnswers] = useState<QuizAnswer[]>([]);
    const [timeRemaining, setTimeRemaining] = useState(
        quiz.timeMinutes * 60 || 0
    );
    const [quizCompleted, setQuizCompleted] = useState(false);
    const [flaggedQuestions, setFlaggedQuestions] = useState<number[]>([]);

    const { mutateAsync, isPending: isSubmitting } = useMutation<
        SubmitQuizResponse,
        Error,
        QuizResultPayload
    >({
        mutationFn: submitQuizResults,
        onSuccess: () => {
            setQuizCompleted(true);
        },
    });

    const navigateToQuestion = (index: number) => {
        if (index >= 0 && index < (quiz.questions?.length || 0)) {
            setCurrentQuestionIndex(index);
        }
    };

    const goToNextQuestion = () => {
        if (currentQuestionIndex < (quiz.questions?.length || 0) - 1) {
            setCurrentQuestionIndex(currentQuestionIndex + 1);
        }
    };

    const goToPreviousQuestion = () => {
        if (currentQuestionIndex > 0) {
            setCurrentQuestionIndex(currentQuestionIndex - 1);
        }
    };

    const updateTimeRemaining = (seconds: number) => {
        setTimeRemaining(seconds);
    };

    const submitAnswer = (questionId: number, selectedOptionId: number) => {
        const existingAnswerIndex = answers.findIndex(
            (a) => a.questionId === questionId
        );

        if (existingAnswerIndex !== -1) {
            const updatedAnswers = [...answers];
            updatedAnswers[existingAnswerIndex] = {
                questionId,
                selectedOptionId,
            };
            setAnswers(updatedAnswers);
        } else {
            setAnswers([...answers, { questionId, selectedOptionId }]);
        }
    };

    const submitQuiz = async (): Promise<number> => {
            const response = await mutateAsync({
                quizId: quiz.id,
                publishedId: quiz.publishedId,
                timeTaken: quiz.timeMinutes * 60 - timeRemaining,
                resultAnswers: answers.map((a) => ({
                    questionId: a.questionId,
                    answerId: a.selectedOptionId,
            })),
        });
        console.log(response);
        return response.id;
    };

    const isQuestionAnswered = (questionId: number) => {
        return answers.some((a) => a.questionId === questionId);
    };

    const getSelectedOptionId = (questionId: number) => {
        const answer = answers.find((a) => a.questionId === questionId);
        return answer ? answer.selectedOptionId : undefined;
    };

    const getCurrentQuestion = () => {
        return quiz.questions?.[currentQuestionIndex];
    };

    const getAnsweredQuestionsCount = () => {
        return answers.length;
    };

    const toggleQuestionFlag = (questionId: number) => {
        if (flaggedQuestions.includes(questionId)) {
            setFlaggedQuestions(
                flaggedQuestions.filter((id) => id !== questionId)
            );
        } else {
            setFlaggedQuestions([...flaggedQuestions, questionId]);
        }
    };

    const isQuestionFlagged = (questionId: number) => {
        return flaggedQuestions.includes(questionId);
    };

    const value = {
        quiz,
        currentQuestionIndex,
        answers,
        timeRemaining,
        quizCompleted,
        flaggedQuestions,
        isSubmitting,
        navigateToQuestion,
        goToNextQuestion,
        goToPreviousQuestion,
        updateTimeRemaining,
        submitAnswer,
        submitQuiz,
        isQuestionAnswered,
        getSelectedOptionId,
        getCurrentQuestion,
        getAnsweredQuestionsCount,
        toggleQuestionFlag,
        isQuestionFlagged,
    };

    return (
        <TakeQuizContext.Provider value={value}>
            {children}
        </TakeQuizContext.Provider>
    );
};

export default TakeQuizContext;
