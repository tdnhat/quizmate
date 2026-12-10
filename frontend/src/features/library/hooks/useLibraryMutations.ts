import { useMutation, useQueryClient } from "@tanstack/react-query";
import { libraryApi } from "../api";
import toast from "react-hot-toast";
import {
    archiveQuiz,
    duplicateQuiz,
    reactivateQuiz,
    updateQuizVisibility,
} from "@/api/quiz";
import { describePublishFailure, publishQuiz } from "@/features/quizzes/services/quizPublisher";
import type { Quiz } from "@/types/quiz";

interface SaveQuizParams {
    quizId: number;
    title?: string;
}

interface SaveQuizResponse {
    isSaved: boolean;
    title?: string;
    quizId: number;
}

interface DeleteQuizParams {
    quizId: number;
    title?: string;
}

const invalidateQuizLists = (queryClient: ReturnType<typeof useQueryClient>) => {
    queryClient.invalidateQueries({ queryKey: ["libraryQuizzes"] });
    queryClient.invalidateQueries({ queryKey: ["savedQuizzes"] });
    queryClient.invalidateQueries({ queryKey: ["quizzes"] });
};

const invalidateChangedQuiz = (queryClient: ReturnType<typeof useQueryClient>, quiz: Quiz) => {
    invalidateQuizLists(queryClient);
    void queryClient.invalidateQueries({ queryKey: ["all-quizzes"], refetchType: "none" });
    void queryClient.invalidateQueries({ queryKey: ["quiz", quiz.slug], refetchType: "none" });
    void queryClient.invalidateQueries({ queryKey: ["quiz-manage", String(quiz.id)], refetchType: "none" });
};

export const useToggleSaveQuizMutation = () => {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: ({ quizId, title }: SaveQuizParams) =>
            libraryApi.toggleSaveQuiz(quizId).then((response) => ({
                ...response,
                title,
                quizId,
            })),
        onSuccess: (data: SaveQuizResponse) => {
            const quizTitle = data.title ? `"${data.title}"` : "Quiz";
            if (data.isSaved) {
                toast.success(`${quizTitle} added to your library`);
            } else {
                toast.success(`${quizTitle} removed from your library`);
            }
            queryClient.setQueryData(["isSaved", data.quizId], {
                isSaved: data.isSaved,
            });
            invalidateQuizLists(queryClient);
        },
        onError: () => {
            toast.error("Failed to update library");
        },
    });
};

export const useDeleteQuizMutation = () => {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: ({ quizId }: DeleteQuizParams) => libraryApi.deleteQuiz(quizId),
        onSuccess: (_, variables) => {
            const quizTitle = variables.title ? `"${variables.title}"` : "Quiz";
            toast.success(`${quizTitle} deleted successfully`);
            invalidateQuizLists(queryClient);
        },
        onError: () => {
            toast.error("Failed to delete quiz");
        },
    });
};

export const useDuplicateQuizMutation = () => {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: (quizId: number) => duplicateQuiz(quizId),
        onSuccess: () => {
            toast.success("Draft copy created");
            void queryClient.invalidateQueries({ queryKey: ["libraryQuizzes"] });
        },
        onError: () => {
            toast.error("Failed to duplicate quiz");
        },
    });
};

export const usePublishOrReactivateQuizMutation = () => {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: async ({ quiz, reactivate }: { quiz: Quiz; reactivate: boolean }) => {
            if (reactivate) {
                await reactivateQuiz(quiz.id);
            } else {
                await publishQuiz(quiz.id);
            }
        },
        onSuccess: (_, { quiz, reactivate }) => {
            toast.success(`"${quiz.title}" ${reactivate ? "reactivated" : "published"}`);
            invalidateChangedQuiz(queryClient, quiz);
        },
        onError: (error) => {
            toast.error(describePublishFailure(error));
        },
    });
};

export const useArchiveQuizMutation = () => {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: (quiz: Quiz) => archiveQuiz(quiz.id),
        onSuccess: (_, quiz) => {
            toast.success(`"${quiz.title}" archived`);
            invalidateChangedQuiz(queryClient, quiz);
        },
        onError: () => {
            toast.error("Failed to archive quiz");
        },
    });
};

export const useToggleVisibilityMutation = () => {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: ({ quiz, isPublic }: { quiz: Quiz; isPublic: boolean }) =>
            updateQuizVisibility(quiz.id, isPublic),
        onSuccess: (_, { quiz, isPublic }) => {
            toast.success(
                isPublic ? "Quiz is now Public" : "Quiz is now Private"
            );
            invalidateChangedQuiz(queryClient, quiz);
        },
        onError: () => {
            toast.error("Failed to update visibility");
        },
    });
};
