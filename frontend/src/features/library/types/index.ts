import { QuizStatus } from "@/types/quiz";

export interface SavedQuizResponse {
    isSaved: boolean;
}

export type LibraryTab = "saved" | "my-quizzes" | "sessions";

export interface QuizQueryParams {
    page?: number;
    pageSize?: number;
    search?: string;
    sortBy?: string;
    isDescending?: boolean;
    tab?: LibraryTab;
    status?: QuizStatus;
    tag?: string;
    timeFrame?: string;
    quizType?: string;
    difficulty?: string;
    duration?: number;
}
