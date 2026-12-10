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
        onSuccess: (copy) => {
            toast.success(`Created draft copy "${copy.title}"`);
            invalidateQuizLists(queryClient);
        },
        onError: () => {
            toast.error("Failed to duplicate quiz");
        },
    });
};

export const usePublishOrReactivateQuizMutation = () => {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: ({ quizId, reactivate }: { quizId: number; reactivate: boolean }) =>
            reactivate ? reactivateQuiz(quizId) : publishQuiz(quizId),
        onSuccess: (updated, { reactivate }) => {
            toast.success(`"${updated.title}" ${reactivate ? "reactivated" : "published"}`);
            invalidateQuizLists(queryClient);
        },
        onError: (error) => {
            toast.error(describePublishFailure(error));
        },
    });
};

export const useArchiveQuizMutation = () => {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: (quizId: number) => archiveQuiz(quizId),
        onSuccess: (updated) => {
            toast.success(`"${updated.title}" archived`);
            invalidateQuizLists(queryClient);
        },
        onError: () => {
            toast.error("Failed to archive quiz");
        },
    });
};

export const useToggleVisibilityMutation = () => {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: ({ quizId, isPublic }: { quizId: number; isPublic: boolean }) =>
            updateQuizVisibility(quizId, isPublic),
        onSuccess: (updated) => {
            toast.success(
                updated.isPublic ? "Quiz is now Public" : "Quiz is now Private"
            );
            invalidateQuizLists(queryClient);
        },
        onError: () => {
            toast.error("Failed to update visibility");
        },
    });
};
