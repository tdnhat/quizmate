import { createContext, useCallback, useContext, useState } from "react";
import type { ReactNode } from "react";
import { useSearchParams } from "react-router-dom";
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
    archiveQuiz: (quiz: Quiz) => void;
    toggleVisibility: (quiz: Quiz, isPublic: boolean) => void;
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

const isValidTab = (tab: string | null): tab is LibraryTab =>
    tab === "my-quizzes" || tab === "saved" || tab === "sessions";

export const LibraryProvider = ({ children }: LibraryProviderProps) => {
    const [searchParams, setSearchParams] = useSearchParams();
    const initialTabParam = searchParams.get("tab");
    const [viewMode, setViewMode] = useState<ViewMode>("grid");
    const [queryParams, setQueryParams] = useState<QuizQueryParams>({
        ...initialQueryParams,
        tab: isValidTab(initialTabParam) ? initialTabParam : "my-quizzes",
    });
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
                setActiveTab: (tab) => {
                    updateQueryParams({ tab, status: undefined, page: 1 });
                    setSearchParams(
                        (prev) => {
                            const next = new URLSearchParams(prev);
                            if (tab === "my-quizzes") {
                                next.delete("tab");
                            } else {
                                next.set("tab", tab);
                            }
                            return next;
                        },
                        { replace: true }
                    );
                },
                viewMode,
                setViewMode,
                deleteQuiz: (quiz) =>
                    deleteQuizMutation({ quizId: quiz.id, title: quiz.title }),
                isDeletingQuiz,
                duplicateQuiz: (quizId) => duplicateQuizMutation(quizId),
                publishOrReactivateQuiz: (quiz) => publishOrReactivate({
                    quiz,
                    reactivate: quiz.status === "Archived" && quiz.publishedId != null,
                }),
                archiveQuiz: (quiz) => archiveQuizMutation(quiz),
                toggleVisibility: (quiz, isPublic) =>
                    toggleVisibilityMutation({ quiz, isPublic }),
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
