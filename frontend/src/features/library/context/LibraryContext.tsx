import { createContext, useCallback, useContext, useState } from "react";
import type { ReactNode } from "react";
import {
    useArchiveQuizMutation,
    useDeleteQuizMutation,
    useDuplicateQuizMutation,
    usePublishOrReactivateQuizMutation,
    useToggleSaveQuizMutation,
    useToggleVisibilityMutation,
} from "../hooks/useLibraryMutations";
import { Quiz } from "@/types/quiz";
import { LibraryTab, QuizQueryParams } from "../types";

type ViewMode = "grid" | "list";

interface LibraryContextType {
    activeTab: LibraryTab;
    setActiveTab: (tab: LibraryTab) => void;
    viewMode: ViewMode;
    setViewMode: (mode: ViewMode) => void;
    deleteQuiz: (quiz: Quiz) => void;
    isDeletingQuiz: boolean;
    duplicateQuiz: (quizId: number) => void;
    publishOrReactivateQuiz: (quiz: Quiz) => void;
    archiveQuiz: (quizId: number) => void;
    toggleVisibility: (quizId: number, isPublic: boolean) => void;
    toggleSaveQuiz: (quizId: number, title?: string) => void;
    queryParams: QuizQueryParams;
    updateQueryParams: (params: Partial<QuizQueryParams>) => void;
}

const initialQueryParams: QuizQueryParams = {
    page: 1,
    pageSize: 9,
    tab: "my-quizzes",
    sortBy: "createdAt",
    isDescending: true,
};

const LibraryContext = createContext<LibraryContextType>({
    activeTab: "my-quizzes",
    setActiveTab: () => {},
    viewMode: "grid",
    setViewMode: () => {},
    deleteQuiz: () => {},
    isDeletingQuiz: false,
    duplicateQuiz: () => {},
    publishOrReactivateQuiz: () => {},
    archiveQuiz: () => {},
    toggleVisibility: () => {},
    toggleSaveQuiz: () => {},
    queryParams: initialQueryParams,
    updateQueryParams: () => {},
});

export const useLibraryContext = () => useContext(LibraryContext);

interface LibraryProviderProps {
    children: ReactNode;
}

export const LibraryProvider = ({ children }: LibraryProviderProps) => {
    const [viewMode, setViewMode] = useState<ViewMode>("grid");
    const [queryParams, setQueryParams] = useState(initialQueryParams);
    const { mutate: toggleSave } = useToggleSaveQuizMutation();
    const { mutate: deleteQuizMutation, isPending: isDeletingQuiz } =
        useDeleteQuizMutation();
    const { mutate: duplicateQuizMutation } = useDuplicateQuizMutation();
    const { mutate: publishOrReactivate } = usePublishOrReactivateQuizMutation();
    const { mutate: archiveQuizMutation } = useArchiveQuizMutation();
    const { mutate: toggleVisibilityMutation } = useToggleVisibilityMutation();

    const updateQueryParams = useCallback((params: Partial<QuizQueryParams>) => {
        setQueryParams((previous) => ({ ...previous, ...params }));
    }, []);

    return (
        <LibraryContext.Provider
            value={{
                activeTab: queryParams.tab ?? "my-quizzes",
                setActiveTab: (tab) =>
                    updateQueryParams({ tab, status: undefined, page: 1 }),
                viewMode,
                setViewMode,
                deleteQuiz: (quiz) =>
                    deleteQuizMutation({ quizId: quiz.id, title: quiz.title }),
                isDeletingQuiz,
                duplicateQuiz: (quizId) => duplicateQuizMutation(quizId),
                publishOrReactivateQuiz: (quiz) => publishOrReactivate({
                    quizId: quiz.id,
                    reactivate: quiz.status === "Archived" && quiz.publishedId != null,
                }),
                archiveQuiz: (quizId) => archiveQuizMutation(quizId),
                toggleVisibility: (quizId, isPublic) =>
                    toggleVisibilityMutation({ quizId, isPublic }),
                toggleSaveQuiz: (quizId, title) => toggleSave({ quizId, title }),
                queryParams,
                updateQueryParams,
            }}
        >
            {children}
        </LibraryContext.Provider>
    );
};

export default LibraryContext;
