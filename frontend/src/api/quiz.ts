import {
    EditableQuiz,
    PagingResult,
    Quiz,
    QuizFilters,
    QuizPublishResult,
    QuizPublishValidation,
    QuizResultPayload,
    SaveQuizDraftPayload,
    SaveQuizDraftResponse,
} from "@/types/quiz";
import { api } from ".";
import type { SubmitQuizPayload } from "@/features/quizzes/contexts/QuizFormContext";

export const getQuizzes = async (filters?: QuizFilters) => {
    const response = await api.get<PagingResult<Quiz>>("/quizzes", { params: filters });
    return response.data;
};

export const getQuizById = async (id: number) => {
    const response = await api.get<Quiz>(`/quizzes/${id}`);
    return response.data;
};

export const getQuizForEdit = async (id: number | string) => {
    const response = await api.get<EditableQuiz>(`/quizzes/${id}/draft`);
    return response.data;
};

export const submitQuizResults = async (payload: QuizResultPayload) => {
    const response = await api.post<number>("/results", payload);
    return response.data;
};

export const uploadQuizThumbnail = async (file: File) => {
    const formData = new FormData();
    formData.append("file", file);
    const response = await api.post("/quizzes/thumbnails", formData, {
        headers: {
            "Content-Type": "multipart/form-data",
        },
    });
    return response.data;
};

export const uploadQuestionImage = async (file: File) => {
    const formData = new FormData();
    formData.append("file", file);
    const response = await api.post("/quizzes/question-images", formData, {
        headers: {
            "Content-Type": "multipart/form-data",
        },
    });
    return response.data;
};

export const submitCreateQuizForm = async (payload: SubmitQuizPayload) => {
    const { isDraft, ...quizData } = payload;

    const {
        title,
        description,
        categoryId,
        thumbnailUrl,
        timeMinutes,
        difficulty,
        passingScore,
        isPublic,
        tags,
        questions,
    } = quizData;

    const response = await api.post<number>("/quizzes", {
        title,
        description,
        categoryId,
        thumbnailUrl,
        timeMinutes,
        difficulty,
        passingScore,
        tags,
        questions,
        isPublic: isPublic ?? true,
        publishImmediately: !isDraft,
    });
    return response.data;
};

export const saveQuizDraft = async (
    payload: SaveQuizDraftPayload,
    quizId?: number | null
): Promise<SaveQuizDraftResponse> => {
    const response = quizId
        ? await api.put<SaveQuizDraftResponse>(`/quizzes/${quizId}/draft`, payload)
        : await api.post<SaveQuizDraftResponse>("/quizzes/drafts", payload);
    return response.data;
};

export const updateQuiz = async (
    quizId: number,
    payload: SaveQuizDraftPayload
): Promise<number> => {
    const response = await api.put<number>(`/quizzes/${quizId}`, payload);
    return response.data;
};

export const requestQuizPublish = async (
    quizId: number,
    expectedDraftVersion?: number | null,
    headers?: Record<string, string>
): Promise<QuizPublishResult> => {
    const response = await api.post<QuizPublishResult>(`/quizzes/${quizId}/publish`, null, {
        params: { expectedDraftVersion },
        headers,
    });
    return response.data;
};

export const getQuizPublishStatus = async (
    quizId: number,
    trackingId: number
): Promise<QuizPublishResult> => {
    const response = await api.get<QuizPublishResult>(`/quizzes/${quizId}/publish-trackings/${trackingId}`);
    return response.data;
};

export const validateQuizPublish = async (quizId: number): Promise<QuizPublishValidation> => {
    const response = await api.get<QuizPublishValidation>(`/quizzes/${quizId}/publish-validation`);
    return response.data;
};

export const archiveQuiz = async (quizId: number): Promise<number> => {
    const response = await api.post<number>(`/quizzes/${quizId}/archive`);
    return response.data;
};

export const reactivateQuiz = async (quizId: number): Promise<number> => {
    const response = await api.post<number>(`/quizzes/${quizId}/reactivate`);
    return response.data;
};

export const updateQuizVisibility = async (
    quizId: number,
    isPublic: boolean
): Promise<number> => {
    const response = await api.patch<number>(`/quizzes/${quizId}/visibility`, {
        isPublic,
    });
    return response.data;
};

export const duplicateQuiz = async (quizId: number): Promise<number> => {
    const response = await api.post<number>(`/quizzes/${quizId}/duplicate`);
    return response.data;
};

export const deleteQuiz = async (quizId: number): Promise<void> => {
    await api.delete(`/quizzes/${quizId}`);
};
