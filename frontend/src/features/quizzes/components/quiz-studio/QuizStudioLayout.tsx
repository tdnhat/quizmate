import { useState } from "react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
    ArrowLeft,
    CheckCircle2,
    Loader2,
    Save,
    Send,
    Settings2,
    Sparkles,
} from "lucide-react";
import { EditableQuiz } from "@/types/quiz";
import { QuizFormValues } from "../../schemas/quizFormSchema";
import { GeneratedQuizPayload, useQuizStudio } from "./useQuizStudio";
import { QuestionSidebar } from "./QuestionSidebar";
import { QuestionEditorCanvas } from "./QuestionEditorCanvas";
import { QuizSettingsDrawer } from "./QuizSettingsDrawer";
import { AIQuizDialog } from "../quiz-form/AIQuizDialog";

interface QuizStudioLayoutProps {
    mode: "create" | "edit";
    initialQuiz?: EditableQuiz;
    initialFormValues?: Partial<QuizFormValues>;
    generatedQuiz?: GeneratedQuizPayload;
}

export const QuizStudioLayout = ({
    mode,
    initialQuiz,
    initialFormValues,
    generatedQuiz,
}: QuizStudioLayoutProps) => {
    const [settingsOpen, setSettingsOpen] = useState(false);
    const [aiDialogOpen, setAiDialogOpen] = useState(false);

    const studio = useQuizStudio({
        mode,
        initialQuiz,
        initialFormValues,
        generatedQuiz,
    });

    const activeQuestion = studio.questions[studio.activeIndex];

    return (
        <div className="space-y-4 py-2">
            {/* Top action bar */}
            <header className="rounded-xl border bg-white px-4 py-3 flex flex-col md:flex-row md:items-center md:justify-between gap-3 shadow-xs">
                <div className="flex items-center gap-3 flex-1 min-w-0">
                    <Button asChild variant="ghost" size="icon">
                        <Link to="/library" title="Back to Library">
                            <ArrowLeft className="h-4 w-4" />
                        </Link>
                    </Button>

                    <Input
                        value={studio.metadata.title}
                        onChange={(e) =>
                            studio.updateMetadata({ title: e.target.value })
                        }
                        placeholder="Enter quiz title..."
                        className="font-semibold text-base border-transparent hover:border-slate-200 focus:border-cyan-500 max-w-md"
                    />

                    <Badge
                        variant="outline"
                        className={
                            studio.status === "Published"
                                ? "border-emerald-300 bg-emerald-50 text-emerald-700"
                                : studio.status === "Archived"
                                  ? "border-slate-300 bg-slate-100 text-slate-600"
                                  : "border-amber-300 bg-amber-50 text-amber-700"
                        }
                    >
                        {studio.status}
                    </Badge>
                    {studio.hasUnpublishedChanges && (
                        <span className="text-xs text-amber-700">Unpublished changes</span>
                    )}

                    <span className="hidden xl:inline-flex items-center gap-1 text-xs text-slate-500">
                        {studio.autosaveState === "saving" && (
                            <>
                                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                Saving draft...
                            </>
                        )}
                        {studio.autosaveState === "saved" &&
                            studio.lastSavedAt && (
                                <>
                                    <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                                    Saved {studio.lastSavedAt.toLocaleTimeString()}
                                </>
                            )}
                        {studio.autosaveState === "error" && (
                            <span role="status" className="text-red-700">Draft save failed</span>
                        )}
                    </span>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                    {mode === "create" && (
                        <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => setAiDialogOpen(true)}
                            className="border-indigo-200 text-indigo-700 hover:bg-indigo-50"
                        >
                            <Sparkles className="h-4 w-4 mr-1.5" />
                            AI Generate
                        </Button>
                    )}

                    <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => setSettingsOpen(true)}
                    >
                        <Settings2 className="h-4 w-4 mr-1.5" />
                        Settings
                        {studio.metadata.categoryId <= 0 && (
                            <span className="ml-1.5 h-2 w-2 rounded-full bg-amber-500" />
                        )}
                    </Button>

                    <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => void studio.saveDraftNow(false)}
                        disabled={studio.autosaveState === "saving" || studio.isSubmitting}
                    >
                        <Save className="h-4 w-4 mr-1.5" />
                        Save Draft
                    </Button>

                    <Button
                        type="button"
                        size="sm"
                        className="bg-cyan-600 hover:bg-cyan-700 text-white"
                        onClick={() => void studio.publishChanges()}
                        disabled={studio.autosaveState === "saving" || studio.isSubmitting}
                    >
                        <Send className="h-4 w-4 mr-1.5" />
                        {studio.isSubmitting
                            ? "Publishing..."
                            : studio.status === "Published"
                              ? "Publish Changes"
                              : "Publish"}
                    </Button>
                </div>
            </header>

            {/* Split-pane Studio */}
            <div className="flex flex-col lg:flex-row gap-4 items-start">
                <QuestionSidebar
                    questions={studio.questions}
                    activeIndex={studio.activeIndex}
                    onSelect={studio.setActiveIndex}
                    onAdd={studio.addQuestion}
                    onDuplicate={studio.duplicateQuestion}
                    onRemove={studio.removeQuestion}
                    onReorder={studio.reorderQuestions}
                />

                {activeQuestion && (
                    <QuestionEditorCanvas
                        question={activeQuestion}
                        questionIndex={studio.activeIndex}
                        isUploadingImage={studio.isUploadingQuestionImage}
                        onUpdate={(updater) =>
                            studio.updateQuestion(studio.activeIndex, updater)
                        }
                        onUploadImage={(file) =>
                            studio.handleUploadQuestionImage(
                                studio.activeIndex,
                                file
                            )
                        }
                    />
                )}
            </div>

            <QuizSettingsDrawer
                open={settingsOpen}
                onOpenChange={setSettingsOpen}
                metadata={studio.metadata}
                isUploadingThumbnail={studio.isUploadingThumbnail}
                onUpdateMetadata={studio.updateMetadata}
                onUploadThumbnail={studio.handleUploadThumbnail}
            />

            {mode === "create" && (
                <AIQuizDialog
                    open={aiDialogOpen}
                    onOpenChange={setAiDialogOpen}
                    onGenerated={(gen) => {
                        studio.applyGeneratedQuiz(gen);
                        setAiDialogOpen(false);
                    }}
                />
            )}
        </div>
    );
};
