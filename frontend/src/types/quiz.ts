import { User } from "./user";

export interface PagingResult<T> {
    items: T[];
    totalCount: number;
    page: number;
    pageSize: number;
}

export type QuizStatus = "Draft" | "Published" | "Archived";

export type QuizFilters = {
    search?: string;
    categorySlug?: string;
    duration?: number;
    isPublic?: boolean;
    difficulty?: DifficultyLevel;
    status?: QuizStatus;
    tag?: string;
    page: number;
    pageSize: number;
    isDescending: boolean;
    sortBy: string;
    categoryId?: number;
    searchText?: string;
    limit?: number;
    sortDirection?: "asc" | "desc";
};

export interface QuizResultAnswer {
    questionId: number;
    answerId: number;
}

export interface QuizResultPayload {
    quizId: number;
    publishedId?: number | null;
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
    timeLimitSeconds?: number | null;
    answers: TakeQuizAnswer[];
    imageUrl?: string;
    timeLimit?: number;
}

export interface Question extends TakeQuizQuestion {
    quizId?: number;
    answers: Answer[];
    explanation?: string;
}

export interface Quiz {
    id: number;
    title: string;
    description?: string;
    categoryId?: number;
    categoryName?: string;
    owner: User;
    thumbnail?: string;
    timeMinutes: number;
    questionCount: number;
    difficulty: DifficultyLevel;
    passingScore?: number;
    isPublic?: boolean;
    status?: QuizStatus;
    rating: number;
    tags: string[];
    completions: number;
    createdAt?: string;
    updatedAt?: string | null;
    publishedAt?: string | null;
    publishedId?: number | null;
    questions?: TakeQuizQuestion[];
}

export interface EditableQuiz extends Quiz {
    categoryId: number;
    passingScore: number;
    isPublic: boolean;
    status: QuizStatus;
    hasUnpublishedChanges?: boolean;
    questions: Question[];
}

export interface SaveQuizDraftResponse {
    id: number;
    draftVersion: number;
    status: QuizStatus;
    publishedId: number | null;
    hasUnpublishedChanges: boolean;
    questions: Array<{ id: number; answerIds: number[] }>;
}

export type QuizPublishStatus = "InProgress" | "Succeeded" | "Failed";

/** One publish request. Sent by POST /publish, GET /publish-trackings/{trackingId} and the QuizPublishHub realtime notice. */
export interface QuizPublishResult {
    trackingId: number;
    quizId: number;
    status: QuizPublishStatus;
    publishedId: number | null;
    errorMessage: string | null;
    createdAt: string;
    completedAt: string | null;
}

/**
 * One reason the draft cannot be published; a null questionIndex refers to the quiz details.
 * isBroken marks a curriculum reference (subject, curriculum, grade, topic) that is missing, inactive or
 * outside the quiz's subject. Optional fields are absent from responses sent before they were added.
 */
export interface QuizPublishError {
    questionIndex: number | null;
    questionId?: number | null;
    field: string;
    message: string;
    isBroken?: boolean;
}

/** Sent by GET /quizzes/{id}/publish-validation: the errors a publish request would report, without publishing. */
export interface QuizPublishValidation {
    isValid: boolean;
    hasBrokenReferences: boolean;
    errors: QuizPublishError[];
}

export interface SaveQuizDraftAnswerPayload {
    id?: number | null;
    text: string;
    isCorrect: boolean;
    explanation?: string;
}

export interface SaveQuizDraftQuestionPayload {
    id?: number | null;
    text: string;
    questionType: "SingleChoice" | "TrueFalse";
    points: number;
    timeLimitSeconds?: number | null;
    imageUrl?: string;
    explanation?: string;
    answers: SaveQuizDraftAnswerPayload[];
}

export interface SaveQuizDraftPayload {
    title: string;
    description?: string;
    categoryId: number;
    thumbnailUrl?: string;
    timeMinutes?: number | null;
    difficulty: DifficultyLevel;
    passingScore: number;
    isPublic: boolean;
    tags: string[];
    questions: SaveQuizDraftQuestionPayload[];
}
