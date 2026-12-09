import { User } from "./user";

export interface PagingResult<T> {
    items: T[];
    totalCount: number;
    page: number;
    pageSize: number;
}

export type QuizFilters = {
    search?: string;
    categorySlug?: string;
    duration?: number;
    isPublic?: boolean;
    difficulty?: DifficultyLevel;
    page: number;
    pageSize: number;
    isDescending: boolean;
    sortBy: string;
    categoryId?: number;
    searchText?: string;
    limit?: number;
    sortDirection?: 'asc' | 'desc';
}

export interface QuizResultAnswer {
    questionId: number;
    answerId: number;
}

export interface QuizResultPayload {
    quizId: number;
    timeTaken: number;
    resultAnswers: QuizResultAnswer[];
}

export type DifficultyLevel = "Beginner" | "Intermediate" | "Advanced";

export interface QuizAuthor {
    id: number;
    name: string;
    avatar: string;
}

export interface TakeQuizAnswer {
    id: number;
    text: string;
}

export interface Answer extends TakeQuizAnswer {
    isCorrect: boolean;
    explanation?: string;
}

export interface TakeQuizQuestion {
    id: number;
    text: string;
    questionType: string;
    points: number;
    answers: TakeQuizAnswer[];
    imageUrl?: string;
    timeLimit?: number;
}

export interface Question extends TakeQuizQuestion {
    quizId: number;
    answers: Answer[];
    explanation?: string;
}

export interface Quiz {
    id: number;
    slug: string;
    title: string;
    description?: string;
    categoryName?: string;
    appUser: User;
    thumbnail?: string;
    timeMinutes: number;
    questionCount: number;
    difficulty: DifficultyLevel;
    rating: number;
    tags: string[];
    completions: number;
    questions?: TakeQuizQuestion[];
}
