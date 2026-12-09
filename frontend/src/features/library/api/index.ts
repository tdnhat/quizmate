import { api } from "@/api";
import { QuizQueryParams, SavedQuizResponse } from "../types";
import { PagingResult, Quiz } from "@/types/quiz";

export const libraryApi = {
    getSavedQuizzes: async (params: QuizQueryParams = {}): Promise<PagingResult<Quiz>> => {
        const response = await api.get<PagingResult<Quiz>>(`/saved-quizzes`, { params });
        return response.data;
    },

    getMyQuizzes: async (params: QuizQueryParams = {}): Promise<PagingResult<Quiz>> => {
        const response = await api.get<PagingResult<Quiz>>(`/quizzes/my-quizzes`, { params });
        return response.data;
    },

    getLibraryQuizzes: async (params: QuizQueryParams = {}): Promise<PagingResult<Quiz>> => {
        const { tab = 'saved', ...restParams } = params;
        if (tab === 'my-quizzes') {
            return libraryApi.getMyQuizzes(restParams);
        }
        return libraryApi.getSavedQuizzes(restParams);
    },

    toggleSaveQuiz: async (quizId: number): Promise<SavedQuizResponse> => {
        const response = await api.post<SavedQuizResponse>(
            `/saved-quizzes/${quizId}/toggle`
        );
        return response.data;
    },

    isQuizSaved: async (quizId: number): Promise<SavedQuizResponse> => {
        const response = await api.get<SavedQuizResponse>(
            `/saved-quizzes/is-saved/${quizId}`
        );
        return response.data;
    },

    deleteQuiz: async (quizId: number): Promise<void> => {
        await api.delete(`/quizzes/${quizId}`);
    },
};
