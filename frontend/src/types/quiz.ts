import { User } from "./user";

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

export interface Answer {
    id: number;
    text: string;
    isCorrect: boolean;
    explanation?: string;
}

export interface Question {
    id: number;
    quizId: number;
    text: string;
    questionType: string;
    points: number;
    answers: Answer[];
    explanation?: string;
    imageUrl?: string;
    timeLimit?: number;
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
    questions?: Question[];
}