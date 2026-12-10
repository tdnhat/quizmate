import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
    AlertCircle,
    ArrowDown,
    ArrowUp,
    Clock,
    Copy,
    GripVertical,
    Plus,
    Trash2,
} from "lucide-react";
import { StudioQuestion, isQuestionPublishable } from "./useQuizStudio";
import { cn } from "@/lib/utils";

interface QuestionSidebarProps {
    questions: StudioQuestion[];
    activeIndex: number;
    onSelect: (index: number) => void;
    onAdd: (type: "SingleChoice" | "TrueFalse") => void;
    onDuplicate: (index: number) => void;
    onRemove: (index: number) => void;
    onReorder: (fromIndex: number, toIndex: number) => void;
}

export const QuestionSidebar = ({
    questions,
    activeIndex,
    onSelect,
    onAdd,
    onDuplicate,
    onRemove,
    onReorder,
}: QuestionSidebarProps) => {
    const [dragIndex, setDragIndex] = useState<number | null>(null);

    return (
        <aside className="w-full lg:w-72 shrink-0 border rounded-xl bg-white p-3 flex flex-col gap-3 max-h-[calc(100vh-12rem)]">
            <div className="flex items-center justify-between px-1">
                <span className="text-sm font-semibold text-slate-800">
                    Questions ({questions.length})
                </span>
                <span className="text-[11px] text-slate-400">Drag to reorder</span>
            </div>

            <div className="flex-1 overflow-y-auto space-y-2 pr-1">
                {questions.map((question, index) => {
                    const issues = isQuestionPublishable(question);
                    const isActive = index === activeIndex;

                    return (
                        <div
                            key={question.localKey}
                            draggable
                            onDragStart={() => setDragIndex(index)}
                            onDragOver={(e) => e.preventDefault()}
                            onDrop={() => {
                                if (dragIndex !== null && dragIndex !== index) {
                                    onReorder(dragIndex, index);
                                }
                                setDragIndex(null);
                            }}
                            onDragEnd={() => setDragIndex(null)}
                            onClick={() => onSelect(index)}
                            className={cn(
                                "group rounded-lg border p-2.5 cursor-pointer transition-all select-none",
                                isActive
                                    ? "border-cyan-500 bg-cyan-50/60 shadow-sm"
                                    : "border-slate-200 hover:border-slate-300 bg-white"
                            )}
                        >
                            <div className="flex items-start justify-between gap-1.5">
                                <div className="flex items-center gap-1.5 min-w-0">
                                    <GripVertical className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                                    <span className="text-xs font-bold text-cyan-700 shrink-0">
                                        {index + 1}.
                                    </span>
                                    <span className="text-xs font-medium text-slate-800 truncate">
                                        {question.text.trim() || "Untitled question"}
                                    </span>
                                </div>
                                {issues.length > 0 && (
                                    <span
                                        title={issues[0]}
                                        className="text-amber-500 shrink-0"
                                    >
                                        <AlertCircle className="h-3.5 w-3.5" />
                                    </span>
                                )}
                            </div>

                            <div className="mt-2 flex items-center justify-between text-[11px] text-slate-500">
                                <div className="flex items-center gap-1.5">
                                    <Badge
                                        variant="secondary"
                                        className="text-[10px] px-1.5 py-0 font-normal"
                                    >
                                        {question.questionType === "TrueFalse"
                                            ? "T/F"
                                            : "Choice"}
                                    </Badge>
                                    {question.timeLimitSeconds && (
                                        <span className="inline-flex items-center gap-0.5">
                                            <Clock className="h-3 w-3" />
                                            {question.timeLimitSeconds}s
                                        </span>
                                    )}
                                </div>

                                <div
                                    className="flex items-center gap-0.5 opacity-80 group-hover:opacity-100"
                                    onClick={(e) => e.stopPropagation()}
                                >
                                    <button
                                        type="button"
                                        onClick={() => onReorder(index, index - 1)}
                                        disabled={index === 0}
                                        className="p-1 rounded hover:bg-slate-200/70 disabled:opacity-30"
                                        title="Move up"
                                    >
                                        <ArrowUp className="h-3 w-3" />
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => onReorder(index, index + 1)}
                                        disabled={index === questions.length - 1}
                                        className="p-1 rounded hover:bg-slate-200/70 disabled:opacity-30"
                                        title="Move down"
                                    >
                                        <ArrowDown className="h-3 w-3" />
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => onDuplicate(index)}
                                        className="p-1 rounded hover:bg-slate-200/70"
                                        title="Duplicate question"
                                    >
                                        <Copy className="h-3 w-3" />
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => onRemove(index)}
                                        className="p-1 rounded hover:bg-red-100 text-red-500"
                                        title="Delete question"
                                    >
                                        <Trash2 className="h-3 w-3" />
                                    </button>
                                </div>
                            </div>
                        </div>
                    );
                })}
            </div>

            <div className="grid grid-cols-2 gap-2 pt-2 border-t">
                <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => onAdd("SingleChoice")}
                    className="text-xs"
                >
                    <Plus className="h-3.5 w-3.5 mr-1" />
                    Choice
                </Button>
                <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => onAdd("TrueFalse")}
                    className="text-xs"
                >
                    <Plus className="h-3.5 w-3.5 mr-1" />
                    True/False
                </Button>
            </div>
        </aside>
    );
};
