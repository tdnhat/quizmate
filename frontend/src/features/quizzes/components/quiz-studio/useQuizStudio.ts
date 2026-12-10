import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";
import {
    DifficultyLevel,
    EditableQuiz,
    QuizStatus,
    SaveQuizDraftPayload,
    SaveQuizDraftQuestionPayload,
} from "@/types/quiz";
import { QuizFormValues } from "../../schemas/quizFormSchema";
import {
    publishQuiz,
    saveQuizDraft,
    updateQuiz,
    uploadQuestionImage,
    uploadQuizThumbnail,
} from "@/api/quiz";

export interface StudioAnswer {
    localKey: string;
    id?: number | null;
    text: string;
    isCorrect: boolean;
    explanation: string;
}

export interface StudioQuestion {
    localKey: string;
    id?: number | null;
    text: string;
    questionType: "SingleChoice" | "TrueFalse";
    points: number;
    timeLimitSeconds: number | null;
    imageUrl: string;
    explanation: string;
    answers: StudioAnswer[];
}

export interface StudioMetadata {
    title: string;
    description: string;
    categoryId: number;
    thumbnailUrl: string;
    timeMinutes: number;
    difficulty: DifficultyLevel;
    passingScore: number;
    isPublic: boolean;
    tags: string[];
}

export interface GeneratedQuizPayload {
    title: string;
    description: string;
    categoryId: number;
    difficulty: DifficultyLevel;
    timeMinutes?: number;
    tags?: string[];
    questions: Array<{
        text: string;
        imageUrl?: string;
        explanation?: string;
        answers: Array<{ text: string; isCorrect: boolean }>;
    }>;
}

const nextKey = () =>
    typeof crypto !== "undefined" && "randomUUID" in crypto
        ? crypto.randomUUID()
        : `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;

export const createEmptyQuestion = (
    type: "SingleChoice" | "TrueFalse" = "SingleChoice"
): StudioQuestion => ({
    localKey: nextKey(),
    id: null,
    text: "",
    questionType: type,
    points: 10,
    timeLimitSeconds: 30,
    imageUrl: "",
    explanation: "",
    answers:
        type === "TrueFalse"
            ? [
                  { localKey: nextKey(), id: null, text: "True", isCorrect: true, explanation: "" },
                  { localKey: nextKey(), id: null, text: "False", isCorrect: false, explanation: "" },
              ]
            : [
                  { localKey: nextKey(), id: null, text: "", isCorrect: true, explanation: "" },
                  { localKey: nextKey(), id: null, text: "", isCorrect: false, explanation: "" },
                  { localKey: nextKey(), id: null, text: "", isCorrect: false, explanation: "" },
                  { localKey: nextKey(), id: null, text: "", isCorrect: false, explanation: "" },
              ],
});

export const isQuestionPublishable = (q: StudioQuestion): string[] => {
    const issues: string[] = [];
    if (!q.text.trim()) {
        issues.push("Question text is empty");
    }
    if (q.points < 1) {
        issues.push("Points must be >= 1");
    }
    if (q.answers.length < 2) {
        issues.push("At least 2 answers required");
    }
    if (q.answers.some((a) => !a.text.trim())) {
        issues.push("All answer options must have text");
    }
    if (!q.answers.some((a) => a.isCorrect)) {
        issues.push("Mark at least one correct answer");
    }
    return issues;
};

const mapQuizToQuestions = (quiz: EditableQuiz): StudioQuestion[] =>
    quiz.questions.map((q) => ({
        localKey: nextKey(),
        id: q.id,
        text: q.text,
        questionType:
            q.questionType === "TrueFalse" ? "TrueFalse" : "SingleChoice",
        points: q.points,
        timeLimitSeconds: q.timeLimitSeconds ?? null,
        imageUrl: q.imageUrl ?? "",
        explanation: q.explanation ?? "",
        answers: q.answers.map((a) => ({
            localKey: nextKey(),
            id: a.id,
            text: a.text,
            isCorrect: a.isCorrect,
            explanation: a.explanation ?? "",
        })),
    }));

interface UseQuizStudioOptions {
    mode: "create" | "edit";
    initialQuiz?: EditableQuiz;
    initialFormValues?: Partial<QuizFormValues>;
    generatedQuiz?: GeneratedQuizPayload;
}

export const useQuizStudio = ({
    mode,
    initialQuiz,
    initialFormValues,
    generatedQuiz,
}: UseQuizStudioOptions) => {
    const navigate = useNavigate();
    const queryClient = useQueryClient();

    const [quizId, setQuizId] = useState<number | null>(initialQuiz?.id ?? null);
    const [status, setStatus] = useState<QuizStatus>(
        initialQuiz?.status ?? "Draft"
    );
    const [metadata, setMetadata] = useState<StudioMetadata>(() => ({
        title: initialQuiz?.title ?? initialFormValues?.title ?? "",
        description:
            initialQuiz?.description ?? initialFormValues?.description ?? "",
        categoryId:
            initialQuiz?.categoryId ?? initialFormValues?.categoryId ?? 0,
        thumbnailUrl:
            initialQuiz?.thumbnail ?? initialFormValues?.thumbnailUrl ?? "",
        timeMinutes:
            initialQuiz?.timeMinutes ?? initialFormValues?.timeMinutes ?? 10,
        difficulty:
            initialQuiz?.difficulty ??
            initialFormValues?.difficulty ??
            "Beginner",
        passingScore:
            initialQuiz?.passingScore ?? initialFormValues?.passingScore ?? 60,
        isPublic: initialQuiz?.isPublic ?? initialFormValues?.isPublic ?? true,
        tags: initialQuiz?.tags ?? initialFormValues?.tags ?? [],
    }));
    const [questions, setQuestions] = useState<StudioQuestion[]>(() => {
        if (initialQuiz) {
            return initialQuiz.questions.length > 0
                ? mapQuizToQuestions(initialQuiz)
                : [createEmptyQuestion()];
        }
        return [createEmptyQuestion()];
    });
    const [activeIndex, setActiveIndex] = useState(0);
    const [autosaveState, setAutosaveState] = useState<
        "idle" | "saving" | "saved" | "error"
    >("idle");
    const [lastSavedAt, setLastSavedAt] = useState<Date | null>(null);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [isUploadingThumbnail, setIsUploadingThumbnail] = useState(false);
    const [isUploadingQuestionImage, setIsUploadingQuestionImage] =
        useState(false);

    const hasDirtyChangesRef = useRef(false);
    const appliedGeneratedRef = useRef(false);

    const applyGeneratedQuiz = useCallback((gen: GeneratedQuizPayload) => {
        setMetadata((prev) => ({
            ...prev,
            title: gen.title || prev.title,
            description: gen.description ?? prev.description,
            categoryId: gen.categoryId || prev.categoryId,
            difficulty: gen.difficulty ?? prev.difficulty,
            timeMinutes: gen.timeMinutes ?? prev.timeMinutes,
            tags: gen.tags ?? prev.tags,
        }));
        const mapped: StudioQuestion[] = gen.questions.map((q) => ({
            localKey: nextKey(),
            id: null,
            text: q.text,
            questionType: "SingleChoice",
            points: 10,
            timeLimitSeconds: 30,
            imageUrl: q.imageUrl ?? "",
            explanation: q.explanation ?? "",
            answers: q.answers.map((a) => ({
                localKey: nextKey(),
                id: null,
                text: a.text,
                isCorrect: a.isCorrect,
                explanation: "",
            })),
        }));
        setQuestions(mapped.length > 0 ? mapped : [createEmptyQuestion()]);
        setActiveIndex(0);
        hasDirtyChangesRef.current = true;
    }, []);

    useEffect(() => {
        if (mode === "create" && !appliedGeneratedRef.current) {
            if (generatedQuiz) {
                appliedGeneratedRef.current = true;
                applyGeneratedQuiz(generatedQuiz);
                sessionStorage.removeItem("generatedQuiz");
            } else {
                const raw = sessionStorage.getItem("generatedQuiz");
                if (raw) {
                    try {
                        const parsed = JSON.parse(raw) as GeneratedQuizPayload;
                        appliedGeneratedRef.current = true;
                        applyGeneratedQuiz(parsed);
                        sessionStorage.removeItem("generatedQuiz");
                    } catch {
                        sessionStorage.removeItem("generatedQuiz");
                    }
                }
            }
        }
    }, [mode, generatedQuiz, applyGeneratedQuiz]);

    const updateMetadata = useCallback((patch: Partial<StudioMetadata>) => {
        hasDirtyChangesRef.current = true;
        setMetadata((prev) => ({ ...prev, ...patch }));
    }, []);

    const updateQuestion = useCallback(
        (index: number, updater: (prev: StudioQuestion) => StudioQuestion) => {
            hasDirtyChangesRef.current = true;
            setQuestions((prev) =>
                prev.map((q, i) => (i === index ? updater(q) : q))
            );
        },
        []
    );

    const addQuestion = useCallback(
        (type: "SingleChoice" | "TrueFalse" = "SingleChoice") => {
            hasDirtyChangesRef.current = true;
            setQuestions((prev) => {
                const next = [...prev, createEmptyQuestion(type)];
                setActiveIndex(next.length - 1);
                return next;
            });
        },
        []
    );

    const duplicateQuestion = useCallback((index: number) => {
        hasDirtyChangesRef.current = true;
        setQuestions((prev) => {
            const target = prev[index];
            if (!target) {
                return prev;
            }
            const copy: StudioQuestion = {
                ...target,
                localKey: nextKey(),
                id: null,
                answers: target.answers.map((a) => ({
                    ...a,
                    localKey: nextKey(),
                    id: null,
                })),
            };
            const next = [
                ...prev.slice(0, index + 1),
                copy,
                ...prev.slice(index + 1),
            ];
            setActiveIndex(index + 1);
            return next;
        });
    }, []);

    const removeQuestion = useCallback((index: number) => {
        hasDirtyChangesRef.current = true;
        setQuestions((prev) => {
            if (prev.length <= 1) {
                toast.error("A quiz keeps at least one question slot.");
                return prev;
            }
            const next = prev.filter((_, i) => i !== index);
            setActiveIndex((current) =>
                current >= next.length ? next.length - 1 : current
            );
            return next;
        });
    }, []);

    const reorderQuestions = useCallback((fromIndex: number, toIndex: number) => {
        if (fromIndex === toIndex) {
            return;
        }
        hasDirtyChangesRef.current = true;
        setQuestions((prev) => {
            if (
                fromIndex < 0 ||
                toIndex < 0 ||
                fromIndex >= prev.length ||
                toIndex >= prev.length
            ) {
                return prev;
            }
            const next = [...prev];
            const [moved] = next.splice(fromIndex, 1);
            next.splice(toIndex, 0, moved);
            return next;
        });
        setActiveIndex(toIndex);
    }, []);

    const buildPayload = useCallback(
        (): SaveQuizDraftPayload => ({
            title: metadata.title.trim() || "Untitled Quiz",
            description: metadata.description,
            categoryId: metadata.categoryId,
            thumbnailUrl: metadata.thumbnailUrl,
            timeMinutes: metadata.timeMinutes,
            difficulty: metadata.difficulty,
            passingScore: metadata.passingScore,
            isPublic: metadata.isPublic,
            tags: metadata.tags,
            questions: questions.map(
                (q): SaveQuizDraftQuestionPayload => ({
                    id: q.id ?? null,
                    text: q.text,
                    questionType: q.questionType,
                    points: Math.max(1, q.points),
                    timeLimitSeconds: q.timeLimitSeconds,
                    imageUrl: q.imageUrl,
                    explanation: q.explanation,
                    answers: q.answers.map((a) => ({
                        id: a.id ?? null,
                        text: a.text,
                        isCorrect: a.isCorrect,
                        explanation: a.explanation,
                    })),
                })
            ),
        }),
        [metadata, questions]
    );

    const syncSavedResponse = useCallback((saved: EditableQuiz) => {
        setQuizId(saved.id);
        setStatus(saved.status);
        setQuestions((prev) =>
            saved.questions.map((serverQ, index) => ({
                localKey: prev[index]?.localKey ?? nextKey(),
                id: serverQ.id,
                text: serverQ.text,
                questionType:
                    serverQ.questionType === "TrueFalse"
                        ? "TrueFalse"
                        : "SingleChoice",
                points: serverQ.points,
                timeLimitSeconds: serverQ.timeLimitSeconds ?? null,
                imageUrl: serverQ.imageUrl ?? "",
                explanation: serverQ.explanation ?? "",
                answers: serverQ.answers.map((serverA, ansIdx) => ({
                    localKey:
                        prev[index]?.answers[ansIdx]?.localKey ?? nextKey(),
                    id: serverA.id,
                    text: serverA.text,
                    isCorrect: serverA.isCorrect,
                    explanation: serverA.explanation ?? "",
                })),
            }))
        );
    }, []);

    const saveDraftNow = useCallback(
        async (silent = false): Promise<EditableQuiz | null> => {
            if (!metadata.title.trim() || metadata.categoryId <= 0) {
                if (!silent) {
                    toast.error(
                        "Please provide a quiz title and category in Settings before saving."
                    );
                }
                return null;
            }
            try {
                setAutosaveState("saving");
                const saved = await saveQuizDraft(buildPayload(), quizId);
                hasDirtyChangesRef.current = false;
                syncSavedResponse(saved);
                setAutosaveState("saved");
                setLastSavedAt(new Date());
                queryClient.invalidateQueries({ queryKey: ["libraryQuizzes"] });
                if (!silent) {
                    toast.success("Draft saved.");
                }
                return saved;
            } catch (err: unknown) {
                setAutosaveState("error");
                if (!silent) {
                    toast.error(
                        err instanceof Error
                            ? err.message
                            : "Failed to save draft."
                    );
                }
                return null;
            }
        },
        [metadata.title, metadata.categoryId, buildPayload, quizId, syncSavedResponse, queryClient]
    );

    // Debounced autosave while editing an incomplete Draft
    useEffect(() => {
        if (
            status !== "Draft" ||
            !hasDirtyChangesRef.current ||
            !metadata.title.trim() ||
            metadata.categoryId <= 0
        ) {
            return;
        }
        const timer = window.setTimeout(() => {
            void saveDraftNow(true);
        }, 2500);
        return () => window.clearTimeout(timer);
    }, [status, metadata, questions, saveDraftNow]);

    const validationErrors = useMemo(() => {
        const errors: string[] = [];
        if (!metadata.title.trim()) {
            errors.push("Quiz title is required.");
        }
        if (metadata.categoryId <= 0) {
            errors.push("Select a category in Quiz Settings.");
        }
        if (questions.length === 0) {
            errors.push("Add at least one question.");
        }
        questions.forEach((q, idx) => {
            const qIssues = isQuestionPublishable(q);
            if (qIssues.length > 0) {
                errors.push(`Question ${idx + 1}: ${qIssues[0]}`);
            }
        });
        return errors;
    }, [metadata.title, metadata.categoryId, questions]);

    const publishOrSaveChanges = useCallback(async () => {
        if (validationErrors.length > 0) {
            toast.error(validationErrors[0]);
            return;
        }
        try {
            setIsSubmitting(true);
            let result: EditableQuiz;
            if (status === "Published" && quizId) {
                result = await updateQuiz(quizId, buildPayload());
                toast.success("Quiz updated successfully.");
            } else {
                const draft = await saveQuizDraft(buildPayload(), quizId);
                result = await publishQuiz(draft.id);
                toast.success("Quiz published!");
            }
            hasDirtyChangesRef.current = false;
            syncSavedResponse(result);
            queryClient.invalidateQueries({ queryKey: ["quizzes"] });
            queryClient.invalidateQueries({ queryKey: ["libraryQuizzes"] });
            navigate("/library");
        } catch (err: unknown) {
            toast.error(
                err instanceof Error ? err.message : "Failed to publish quiz."
            );
        } finally {
            setIsSubmitting(false);
        }
    }, [
        validationErrors,
        status,
        quizId,
        buildPayload,
        syncSavedResponse,
        queryClient,
        navigate,
    ]);

    const handleUploadThumbnail = useCallback(
        async (file: File) => {
            try {
                setIsUploadingThumbnail(true);
                const res = await uploadQuizThumbnail(file);
                if (res?.thumbnailUrl) {
                    updateMetadata({ thumbnailUrl: res.thumbnailUrl });
                    toast.success("Thumbnail uploaded.");
                }
            } catch {
                toast.error("Failed to upload thumbnail.");
            } finally {
                setIsUploadingThumbnail(false);
            }
        },
        [updateMetadata]
    );

    const handleUploadQuestionImage = useCallback(
        async (index: number, file: File) => {
            try {
                setIsUploadingQuestionImage(true);
                const res = await uploadQuestionImage(file);
                if (res?.thumbnailUrl) {
                    updateQuestion(index, (prev) => ({
                        ...prev,
                        imageUrl: res.thumbnailUrl,
                    }));
                    toast.success("Question image uploaded.");
                }
            } catch {
                toast.error("Failed to upload question image.");
            } finally {
                setIsUploadingQuestionImage(false);
            }
        },
        [updateQuestion]
    );

    return {
        quizId,
        status,
        metadata,
        questions,
        activeIndex,
        setActiveIndex,
        autosaveState,
        lastSavedAt,
        isSubmitting,
        isUploadingThumbnail,
        isUploadingQuestionImage,
        validationErrors,
        updateMetadata,
        updateQuestion,
        addQuestion,
        duplicateQuestion,
        removeQuestion,
        reorderQuestions,
        saveDraftNow,
        publishOrSaveChanges,
        handleUploadThumbnail,
        handleUploadQuestionImage,
        applyGeneratedQuiz,
    };
};
