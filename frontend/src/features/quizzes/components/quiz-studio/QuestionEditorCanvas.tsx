import { ChangeEvent } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import { CheckCircle2, Circle, ImagePlus, Plus, Trash2 } from "lucide-react";
import { StudioQuestion } from "./useQuizStudio";
import { cn } from "@/lib/utils";

const OPTION_STYLES = [
    "border-rose-200 bg-rose-50/40",
    "border-sky-200 bg-sky-50/40",
    "border-amber-200 bg-amber-50/40",
    "border-emerald-200 bg-emerald-50/40",
    "border-violet-200 bg-violet-50/40",
    "border-teal-200 bg-teal-50/40",
];

interface QuestionEditorCanvasProps {
    question: StudioQuestion;
    questionIndex: number;
    isUploadingImage: boolean;
    onUpdate: (updater: (prev: StudioQuestion) => StudioQuestion) => void;
    onUploadImage: (file: File) => Promise<void>;
}

export const QuestionEditorCanvas = ({
    question,
    questionIndex,
    isUploadingImage,
    onUpdate,
    onUploadImage,
}: QuestionEditorCanvasProps) => {
    const handleTypeChange = (type: "SingleChoice" | "TrueFalse") => {
        onUpdate((prev) => {
            if (prev.questionType === type) {
                return prev;
            }
            if (type === "TrueFalse") {
                return {
                    ...prev,
                    questionType: "TrueFalse",
                    answers: [
                        {
                            localKey: prev.answers[0]?.localKey ?? `tf-t-${Date.now()}`,
                            id: null,
                            text: "True",
                            isCorrect: true,
                            explanation: "",
                        },
                        {
                            localKey: prev.answers[1]?.localKey ?? `tf-f-${Date.now()}`,
                            id: null,
                            text: "False",
                            isCorrect: false,
                            explanation: "",
                        },
                    ],
                };
            }
            return {
                ...prev,
                questionType: "SingleChoice",
            };
        });
    };

    const handleSelectCorrect = (answerIdx: number) => {
        onUpdate((prev) => ({
            ...prev,
            answers: prev.answers.map((ans, idx) => ({
                ...ans,
                isCorrect: idx === answerIdx,
            })),
        }));
    };

    const handleFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (file) {
            await onUploadImage(file);
            e.target.value = "";
        }
    };

    return (
        <div className="flex-1 rounded-xl border bg-white p-5 space-y-6">
            {/* Top controls */}
            <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b">
                <div className="flex items-center gap-2">
                    <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-cyan-600 text-white text-xs font-bold">
                        {questionIndex + 1}
                    </span>
                    <span className="font-semibold text-slate-800">
                        Question Editor
                    </span>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                    <Select
                        value={question.questionType}
                        onValueChange={(val) =>
                            handleTypeChange(val as "SingleChoice" | "TrueFalse")
                        }
                    >
                        <SelectTrigger className="w-36 h-9">
                            <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="SingleChoice">Single Choice</SelectItem>
                            <SelectItem value="TrueFalse">True / False</SelectItem>
                        </SelectContent>
                    </Select>

                    <Select
                        value={
                            question.timeLimitSeconds
                                ? String(question.timeLimitSeconds)
                                : "none"
                        }
                        onValueChange={(val) =>
                            onUpdate((prev) => ({
                                ...prev,
                                timeLimitSeconds:
                                    val === "none" ? null : Number(val),
                            }))
                        }
                    >
                        <SelectTrigger className="w-32 h-9">
                            <SelectValue placeholder="Timer" />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="none">No timer</SelectItem>
                            <SelectItem value="15">15 sec</SelectItem>
                            <SelectItem value="20">20 sec</SelectItem>
                            <SelectItem value="30">30 sec</SelectItem>
                            <SelectItem value="45">45 sec</SelectItem>
                            <SelectItem value="60">60 sec</SelectItem>
                            <SelectItem value="90">90 sec</SelectItem>
                            <SelectItem value="120">120 sec</SelectItem>
                        </SelectContent>
                    </Select>

                    <div className="flex items-center gap-1.5">
                        <Label htmlFor="q-points" className="text-xs text-slate-500">
                            Pts
                        </Label>
                        <Input
                            id="q-points"
                            type="number"
                            min={1}
                            max={1000}
                            value={question.points}
                            onChange={(e) =>
                                onUpdate((prev) => ({
                                    ...prev,
                                    points: Math.max(1, Number(e.target.value) || 1),
                                }))
                            }
                            className="w-20 h-9"
                        />
                    </div>
                </div>
            </div>

            {/* Question text + media */}
            <div className="space-y-3">
                <Textarea
                    value={question.text}
                    onChange={(e) =>
                        onUpdate((prev) => ({ ...prev, text: e.target.value }))
                    }
                    placeholder="Start typing your question here..."
                    rows={3}
                    className="text-base font-medium resize-none"
                />

                <div className="flex flex-wrap items-center gap-3">
                    <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-dashed text-xs text-slate-600 hover:bg-slate-50 cursor-pointer">
                        <ImagePlus className="h-4 w-4 text-cyan-600" />
                        <span>
                            {isUploadingImage ? "Uploading..." : "Upload Image"}
                        </span>
                        <input
                            type="file"
                            accept="image/*"
                            onChange={handleFileChange}
                            disabled={isUploadingImage}
                            className="hidden"
                        />
                    </label>

                    {question.imageUrl && (
                        <div className="flex items-center gap-2">
                            <img
                                src={question.imageUrl}
                                alt="Question attachment"
                                className="h-12 w-20 rounded object-cover border"
                            />
                            <Button
                                type="button"
                                size="sm"
                                variant="ghost"
                                className="text-xs text-red-500"
                                onClick={() =>
                                    onUpdate((prev) => ({ ...prev, imageUrl: "" }))
                                }
                            >
                                Remove image
                            </Button>
                        </div>
                    )}
                </div>
            </div>

            {/* Answer cards grid */}
            <div className="space-y-3">
                <div className="flex items-center justify-between">
                    <Label className="text-sm font-semibold text-slate-700">
                        Answers (click the check icon to mark the correct one)
                    </Label>
                    {question.questionType === "SingleChoice" &&
                        question.answers.length < 6 && (
                            <Button
                                type="button"
                                size="sm"
                                variant="outline"
                                onClick={() =>
                                    onUpdate((prev) => ({
                                        ...prev,
                                        answers: [
                                            ...prev.answers,
                                            {
                                                localKey: `ans-${Date.now()}`,
                                                id: null,
                                                text: "",
                                                isCorrect: false,
                                                explanation: "",
                                            },
                                        ],
                                    }))
                                }
                            >
                                <Plus className="h-3.5 w-3.5 mr-1" />
                                Add answer
                            </Button>
                        )}
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {question.answers.map((answer, ansIdx) => (
                        <div
                            key={answer.localKey}
                            className={cn(
                                "rounded-lg border-2 p-3 space-y-2 transition-all",
                                OPTION_STYLES[ansIdx % OPTION_STYLES.length],
                                answer.isCorrect && "ring-2 ring-emerald-500 border-emerald-400"
                            )}
                        >
                            <div className="flex items-center gap-2">
                                <button
                                    type="button"
                                    onClick={() => handleSelectCorrect(ansIdx)}
                                    className="shrink-0 cursor-pointer"
                                    title="Mark as correct answer"
                                >
                                    {answer.isCorrect ? (
                                        <CheckCircle2 className="h-5 w-5 text-emerald-600" />
                                    ) : (
                                        <Circle className="h-5 w-5 text-slate-400 hover:text-slate-600" />
                                    )}
                                </button>

                                <Input
                                    value={answer.text}
                                    onChange={(e) =>
                                        onUpdate((prev) => ({
                                            ...prev,
                                            answers: prev.answers.map((a, i) =>
                                                i === ansIdx
                                                    ? { ...a, text: e.target.value }
                                                    : a
                                            ),
                                        }))
                                    }
                                    placeholder={`Answer ${ansIdx + 1}`}
                                    className="bg-white"
                                />

                                {question.questionType === "SingleChoice" &&
                                    question.answers.length > 2 && (
                                        <Button
                                            type="button"
                                            size="icon"
                                            variant="ghost"
                                            className="h-8 w-8 text-slate-400 hover:text-red-500 shrink-0"
                                            onClick={() =>
                                                onUpdate((prev) => ({
                                                    ...prev,
                                                    answers: prev.answers.filter(
                                                        (_, i) => i !== ansIdx
                                                    ),
                                                }))
                                            }
                                        >
                                            <Trash2 className="h-3.5 w-3.5" />
                                        </Button>
                                    )}
                            </div>

                            <Input
                                value={answer.explanation}
                                onChange={(e) =>
                                    onUpdate((prev) => ({
                                        ...prev,
                                        answers: prev.answers.map((a, i) =>
                                            i === ansIdx
                                                ? { ...a, explanation: e.target.value }
                                                : a
                                        ),
                                    }))
                                }
                                placeholder="Optional explanation for this answer..."
                                className="bg-white/80 text-xs h-8"
                            />
                        </div>
                    ))}
                </div>
            </div>

            {/* Question explanation */}
            <div className="space-y-1.5 pt-2 border-t">
                <Label className="text-xs font-medium text-slate-600">
                    Question Explanation (shown after answering)
                </Label>
                <Input
                    value={question.explanation}
                    onChange={(e) =>
                        onUpdate((prev) => ({
                            ...prev,
                            explanation: e.target.value,
                        }))
                    }
                    placeholder="Explain the key takeaway for this question..."
                />
            </div>
        </div>
    );
};
