import { Quiz } from "@/types/quiz";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { useIsSaved } from "../hooks/useIsSaved";
import { useState, useEffect, useCallback } from "react";
import { useLibraryContext } from "../context/LibraryContext";
import {
    QuizCardThumbnail,
    QuizCardContent,
    QuizDeleteDialog,
} from "./quiz-card";

interface QuizCardProps {
    quiz: Quiz;
    viewMode?: "grid" | "list";
}

const QuizCard = ({ quiz, viewMode = "grid" }: QuizCardProps) => {
    const isListView = viewMode === "list";
    const { data: savedData } = useIsSaved(quiz.id);
    const {
        deleteQuiz,
        isDeletingQuiz,
        duplicateQuiz,
        publishOrReactivateQuiz,
        archiveQuiz,
        toggleVisibility,
        activeTab,
        toggleSaveQuiz,
        updateQueryParams,
    } = useLibraryContext();

    const [isSaved, setIsSaved] = useState(false);
    const [showDeleteDialog, setShowDeleteDialog] = useState(false);

    useEffect(() => {
        if (savedData?.isSaved !== undefined) {
            setIsSaved(savedData.isSaved);
        }
    }, [savedData]);

    useEffect(() => {
        return () => {
            if (showDeleteDialog) {
                document.body.style.removeProperty("pointer-events");
            }
        };
    }, [showDeleteDialog]);

    const handleToggleSave = useCallback(
        (e: React.MouseEvent) => {
            e.preventDefault();
            e.stopPropagation();
            setIsSaved(!isSaved);
            toggleSaveQuiz(quiz.id, quiz.title);
        },
        [isSaved, quiz.id, quiz.title, toggleSaveQuiz]
    );

    const handleDelete = useCallback((e: React.MouseEvent) => {
        e.preventDefault();
        e.stopPropagation();
        setShowDeleteDialog(true);
    }, []);

    const confirmDelete = useCallback(() => {
        deleteQuiz(quiz);
        setShowDeleteDialog(false);
    }, [deleteQuiz, quiz]);

    const handleOpenChange = useCallback((open: boolean) => {
        setShowDeleteDialog(open);
        if (!open) {
            document.body.style.removeProperty("pointer-events");
        }
    }, []);

    const showManageOptions = activeTab === "my-quizzes";

    return (
        <>
            <div className="h-full group">
                <Card
                    className={cn(
                        "h-full gap-0 border-gray-100 hover:border-gray-200 hover:shadow-lg transition-all overflow-hidden",
                        isListView ? "flex flex-row items-stretch py-0" : "py-0"
                    )}
                >
                    <QuizCardThumbnail
                        quiz={quiz}
                        viewMode={viewMode}
                        isSaved={isSaved}
                        isDeletingQuiz={isDeletingQuiz}
                        showDeleteOption={showManageOptions}
                        onToggleSave={handleToggleSave}
                        onDuplicate={() => duplicateQuiz(quiz.id)}
                        onPublishOrReactivate={() => publishOrReactivateQuiz(quiz)}
                        onArchive={() => archiveQuiz(quiz.id)}
                        onToggleVisibility={() =>
                            toggleVisibility(quiz.id, !(quiz.isPublic ?? true))
                        }
                        onDelete={handleDelete}
                    />

                    <QuizCardContent
                        quiz={quiz}
                        viewMode={viewMode}
                        showStatusBadges={showManageOptions}
                        onSelectTag={(tag) => updateQueryParams({ tag, page: 1 })}
                    />
                </Card>
            </div>

            <QuizDeleteDialog
                quiz={quiz}
                open={showDeleteDialog}
                onOpenChange={handleOpenChange}
                onConfirm={confirmDelete}
                isDeleting={isDeletingQuiz}
            />
        </>
    );
};

export default QuizCard;
