import { useAuth } from "@/features/auth/hooks/useAuth";
import { useQuery } from "@tanstack/react-query";
import { libraryApi } from "../api";
import { QuizQueryParams } from "../types";

export const useLibraryQuizzesQuery = (params: QuizQueryParams = {}) => {
    const { user } = useAuth();
    return useQuery({
        queryKey: ["libraryQuizzes", params, user?.id],
        queryFn: async () => {
            // Add a minimum loading time of 500ms for better UX
            const startTime = Date.now();
            const result = await libraryApi.getLibraryQuizzes(params);
            const elapsedTime = Date.now() - startTime;
            
            // If the query was too fast, add a delay for better UX
            if (elapsedTime < 500) {
                await new Promise(resolve => setTimeout(resolve, 500 - elapsedTime));
            }
            
            return result;
        },
        enabled: params.tab !== "sessions",
    });
};

export const useSavedQuizzesQuery = (params: QuizQueryParams = {}) => {
    const { user } = useAuth();
    return useQuery({
        queryKey: ["savedQuizzes", params, user?.id],
        queryFn: async () => {
            // Add a minimum loading time of 500ms for better UX
            const startTime = Date.now();
            const result = await libraryApi.getSavedQuizzes(params);
            const elapsedTime = Date.now() - startTime;
            
            // If the query was too fast, add a delay for better UX
            if (elapsedTime < 500) {
                await new Promise(resolve => setTimeout(resolve, 500 - elapsedTime));
            }
            
            return result;
        },
        enabled: params.tab !== "sessions",
    });
};

export const useIsQuizSavedQuery = (quizId: number) => {
    const { user } = useAuth();
    return useQuery({
        queryKey: ["isQuizSaved", quizId, user?.id],
        queryFn: async () => {
            // Add a minimum loading time of 500ms for better UX
            const startTime = Date.now();
            const result = await libraryApi.isQuizSaved(quizId);
            const elapsedTime = Date.now() - startTime;
            
            // If the query was too fast, add a delay for better UX
            if (elapsedTime < 500) {
                await new Promise(resolve => setTimeout(resolve, 500 - elapsedTime));
            }
            
            return result;
        },
        enabled: !!quizId,
    });
};
