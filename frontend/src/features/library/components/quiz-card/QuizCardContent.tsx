import { Quiz } from "@/types/quiz";
import { Link } from "react-router-dom";
import AuthorInfo from "@/features/quizzes/components/quiz-card/AuthorInfo";
import RatingDisplay from "@/features/quizzes/components/quiz-card/RatingDisplay";
import QuizStatistics from "@/features/quizzes/components/quiz-card/QuizStatistics";
import { CardContent, CardFooter } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { Lock } from "lucide-react";

interface QuizCardContentProps {
    quiz: Quiz;
    viewMode: "grid" | "list";
    showStatusBadges?: boolean;
    onSelectTag?: (tag: string) => void;
}

const QuizCardContent = ({
    quiz,
    viewMode,
    showStatusBadges = false,
    onSelectTag,
}: QuizCardContentProps) => {
    const isListView = viewMode === "list";
    const detailLink =
        showStatusBadges && quiz.status === "Draft"
            ? `/quizzes/${quiz.id}/edit`
            : `/quizzes/${quiz.slug}`;

    return (
        <div
            className={cn(
                "flex flex-col",
                isListView ? "flex-1 justify-between" : ""
            )}
        >
            <CardContent
                className={cn("p-4 space-y-2", isListView ? "mb-auto" : "")}
            >
                {showStatusBadges && (
                    <div className="flex flex-wrap items-center gap-1.5">
                        {quiz.status && (
                            <Badge
                                variant="outline"
                                className={cn(
                                    "text-[10px] px-1.5 py-0",
                                    quiz.status === "Published"
                                        ? "border-emerald-300 bg-emerald-50 text-emerald-700"
                                        : quiz.status === "Archived"
                                          ? "border-slate-300 bg-slate-100 text-slate-600"
                                          : "border-amber-300 bg-amber-50 text-amber-700"
                                )}
                            >
                                {quiz.status}
                            </Badge>
                        )}
                        {quiz.isPublic === false && (
                            <Badge
                                variant="secondary"
                                className="text-[10px] px-1.5 py-0 inline-flex items-center gap-0.5"
                            >
                                <Lock className="h-2.5 w-2.5" />
                                Private
                            </Badge>
                        )}
                    </div>
                )}

                <Link to={detailLink} className="block">
                    <h3 className="font-semibold text-gray-800 line-clamp-1 group-hover:text-indigo-600 transition-colors">
                        {quiz.title}
                    </h3>
                </Link>

                <p
                    className={cn(
                        "text-gray-500 text-sm mt-1",
                        !isListView && "line-clamp-2"
                    )}
                >
                    {quiz.description}
                </p>

                {quiz.tags && quiz.tags.length > 0 && (
                    <div className="flex flex-wrap gap-1 pt-1">
                        {quiz.tags.slice(0, 3).map((tag) => (
                            <button
                                key={tag}
                                type="button"
                                onClick={(e) => {
                                    e.preventDefault();
                                    e.stopPropagation();
                                    onSelectTag?.(tag);
                                }}
                                className="text-[11px] px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 hover:bg-cyan-50 hover:text-cyan-700 cursor-pointer"
                            >
                                #{tag}
                            </button>
                        ))}
                    </div>
                )}
            </CardContent>

            <CardFooter
                className={cn(
                    "p-4 pt-0 flex-col items-start mt-auto",
                    isListView ? "mt-3" : ""
                )}
            >
                <div className="flex items-center w-full justify-between">
                    <AuthorInfo
                        userName={quiz.appUser.userName}
                        displayName={quiz.appUser.displayName}
                        avatarUrl={quiz.appUser.avatarUrl}
                    />

                    <RatingDisplay rating={quiz.rating} />
                </div>

                <QuizStatistics
                    timeMinutes={quiz.timeMinutes}
                    questionCount={quiz.questionCount || 0}
                    completions={quiz.completions}
                />
            </CardFooter>
        </div>
    );
};

export default QuizCardContent;
