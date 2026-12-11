import { useAuth } from "@/features/auth/hooks/useAuth";
import { getQuizResult } from "@/api/result";
import { Question, Quiz } from "@/types/quiz";
import { useQuery } from "@tanstack/react-query";
import { createContext, ReactNode } from "react";
import { User } from "@/types/user";

// Result Answer type from backend
export interface ResultAnswer {
    id: number;
    resultId: number;
    questionId: number;
    answerId: number;
    // Null while an exam assignment keeps its answers hidden.
    isCorrect: boolean | null;
    earnedPoints: number | null;
}

// Quiz with additional fields from backend
export interface QuizWithDetails extends Quiz {
    owner: User;
    tags: string[];
    questions: Question[];
    passingScore: number;
    isPublic: boolean;
    rating: number;
    completions: number;
    categoryName: string;
}

// Main Quiz Result type matching backend response
export interface QuizResult {
    id: number;
    quiz: QuizWithDetails;
    userId: number;
    score: number;
    maxScore: number;
    correctAnswersCount: number;
    incorrectAnswersCount: number;
    unansweredCount: number;
    isPassed: boolean;
    passRate: number;
    attemptedAt: string;
    timeTaken: number;
    // False while an exam assignment keeps correctness, points per answer and explanations hidden.
    answersRevealed: boolean;
    resultAnswers: ResultAnswer[];
}

type QuizResultsContextType = {
    isLoading: boolean;
    quizResult: QuizResult | null;
};

export const QuizResultsContext = createContext<
    QuizResultsContextType | undefined
>(undefined);

interface QuizResultsProviderProps {
    children: ReactNode;
    resultId: number;
}

export const QuizResultsProvider = ({
    children,
    resultId,
}: QuizResultsProviderProps) => {
    const { user } = useAuth();
    const { data: quizResult, isLoading } = useQuery({
        queryKey: ["quizResult", resultId, user?.id],
        queryFn: () => getQuizResult(resultId),
    });

    const value = {
        isLoading,
        quizResult: quizResult || null,
    };

    return (
        <QuizResultsContext.Provider value={value}>
            {children}
        </QuizResultsContext.Provider>
    );
};
