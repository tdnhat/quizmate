import { Quiz } from "@/types/quiz";
import { Link } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import QuizThumbnail from "@/features/quizzes/components/quiz-card/QuizThumbnail";
import { cn } from "@/lib/utils";
import {
    BookmarkIcon,
    Bookmark,
    MoreVertical,
    Eye,
    Trash2,
    Pencil,
    Copy,
    Send,
    Archive,
    Globe,
    Lock,
} from "lucide-react";
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

interface QuizCardThumbnailProps {
    quiz: Quiz;
    viewMode: "grid" | "list";
    isSaved: boolean;
    isDeletingQuiz: boolean;
    showDeleteOption: boolean;
    onToggleSave: (e: React.MouseEvent) => void;
    onDuplicate: () => void;
    onPublishOrReactivate: () => void;
    onArchive: () => void;
    onToggleVisibility: () => void;
    onDelete: (e: React.MouseEvent) => void;
}

const QuizCardThumbnail = ({
    quiz,
    viewMode,
    isSaved,
    isDeletingQuiz,
    showDeleteOption,
    onToggleSave,
    onDuplicate,
    onPublishOrReactivate,
    onArchive,
    onToggleVisibility,
    onDelete,
}: QuizCardThumbnailProps) => {
    const isListView = viewMode === "list";
    const isPublished = (quiz.status ?? "Published") === "Published";
    const isArchived = quiz.status === "Archived";
    const isPublic = quiz.isPublic ?? true;

    return (
        <div
            className={cn(
                "overflow-hidden relative",
                isListView ? "flex-shrink-0 w-48 self-stretch" : ""
            )}
        >
            <div className={isListView ? "h-full" : ""}>
                <QuizThumbnail quiz={quiz} viewMode={viewMode} />
            </div>

            {/* Three dots menu */}
            <div className="absolute top-2 left-2 z-10">
                <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                        <button
                            className="bg-white/85 rounded-full p-1.5 hover:bg-white transition-colors"
                            onClick={(e) => e.stopPropagation()}
                        >
                            <MoreVertical className="h-4 w-4 text-gray-700" />
                        </button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="start" className="w-52">
                        <DropdownMenuItem asChild>
                            <Link
                                to={`/quizzes/${quiz.slug}`}
                                className="flex items-center cursor-pointer"
                            >
                                <Eye className="mr-2 h-4 w-4" />
                                <span>View Details</span>
                            </Link>
                        </DropdownMenuItem>

                        {showDeleteOption && (
                            <DropdownMenuItem asChild>
                                <Link
                                    to={`/quizzes/${quiz.id}/edit`}
                                    className="flex items-center cursor-pointer"
                                >
                                    <Pencil className="mr-2 h-4 w-4" />
                                    <span>Edit in Studio</span>
                                </Link>
                            </DropdownMenuItem>
                        )}

                        <DropdownMenuItem
                            onClick={(e) => {
                                e.stopPropagation();
                                onDuplicate();
                            }}
                            className="flex items-center cursor-pointer"
                        >
                            <Copy className="mr-2 h-4 w-4" />
                            <span>Duplicate as Draft</span>
                        </DropdownMenuItem>

                        {showDeleteOption && (
                            <>
                                <DropdownMenuSeparator />
                                {!isPublished && (
                                    <DropdownMenuItem
                                        onClick={(e) => {
                                            e.stopPropagation();
                                            onPublishOrReactivate();
                                        }}
                                        className="flex items-center cursor-pointer text-emerald-700"
                                    >
                                        <Send className="mr-2 h-4 w-4" />
                                        <span>{isArchived && quiz.publishedId != null ? "Reactivate Quiz" : "Publish Quiz"}</span>
                                    </DropdownMenuItem>
                                )}

                                {!isArchived && (
                                    <DropdownMenuItem
                                        onClick={(e) => {
                                            e.stopPropagation();
                                            onArchive();
                                        }}
                                        className="flex items-center cursor-pointer"
                                    >
                                        <Archive className="mr-2 h-4 w-4" />
                                        <span>Archive Quiz</span>
                                    </DropdownMenuItem>
                                )}

                                <DropdownMenuItem
                                    onClick={(e) => {
                                        e.stopPropagation();
                                        onToggleVisibility();
                                    }}
                                    className="flex items-center cursor-pointer"
                                >
                                    {isPublic ? (
                                        <>
                                            <Lock className="mr-2 h-4 w-4" />
                                            <span>Make Private</span>
                                        </>
                                    ) : (
                                        <>
                                            <Globe className="mr-2 h-4 w-4" />
                                            <span>Make Public</span>
                                        </>
                                    )}
                                </DropdownMenuItem>

                                <DropdownMenuSeparator />
                                <DropdownMenuItem
                                    onClick={onDelete}
                                    className="flex items-center cursor-pointer text-red-600 focus:text-red-600"
                                    disabled={isDeletingQuiz}
                                >
                                    <Trash2 className="mr-2 h-4 w-4" />
                                    <span>
                                        {isDeletingQuiz
                                            ? "Deleting..."
                                            : "Delete Quiz"}
                                    </span>
                                </DropdownMenuItem>
                            </>
                        )}
                    </DropdownMenuContent>
                </DropdownMenu>
            </div>

            {/* Bookmark button */}
            <button
                onClick={onToggleSave}
                className="absolute top-2 right-2 bg-white/80 rounded-full p-1 transition-all z-10"
                aria-label={isSaved ? "Remove from library" : "Add to library"}
            >
                <AnimatePresence mode="wait">
                    {isSaved ? (
                        <motion.div
                            key="saved"
                            initial={{ scale: 0.5, opacity: 0 }}
                            animate={{
                                scale: 1,
                                opacity: 1,
                                rotate: [0, 15, -15, 0],
                            }}
                            exit={{ scale: 0.5, opacity: 0 }}
                            transition={{
                                duration: 0.3,
                                rotate: { duration: 0.4 },
                            }}
                            className="text-yellow-500 hover:text-yellow-600"
                        >
                            <Bookmark className="w-5 h-5 fill-yellow-500" />
                        </motion.div>
                    ) : (
                        <motion.div
                            key="unsaved"
                            initial={{ scale: 0.5, opacity: 0 }}
                            animate={{ scale: 1, opacity: 1 }}
                            exit={{ scale: 0.5, opacity: 0 }}
                            transition={{ duration: 0.3 }}
                            className="text-yellow-500 hover:text-yellow-600"
                        >
                            <BookmarkIcon className="w-5 h-5" />
                        </motion.div>
                    )}
                </AnimatePresence>
            </button>
        </div>
    );
};

export default QuizCardThumbnail;
