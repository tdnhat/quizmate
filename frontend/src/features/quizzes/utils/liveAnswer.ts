import { LiveAnswerSubmission } from "@/features/quizzes/api/sessionApi";

/** The parts of a live question that decide which answer shape it takes. */
export interface LiveAnswerQuestion {
    questionType: string;
    answers: { id: number; text: string }[];
}

/** Whether the draft holds a complete answer for the question's type, so it can be submitted. */
export const isLiveAnswerReady = (
    question: LiveAnswerQuestion | null | undefined,
    draft: LiveAnswerSubmission | null | undefined
): draft is LiveAnswerSubmission => {
    if (!question || !draft) return false;

    switch (question.questionType) {
        case "MultipleChoice":
            return (draft.selectedAnswerIds?.length ?? 0) > 0;
        case "FillInTheBlank":
            return (draft.textAnswer?.trim().length ?? 0) > 0;
        case "Matching":
            return (draft.matchingPairs?.length ?? 0) === question.answers.length
                && draft.matchingPairs!.every((pair) => pair.matchedText.length > 0);
        case "Ordering":
            return (draft.orderedAnswerIds?.length ?? 0) === question.answers.length;
        default:
            return !!draft.answerId;
    }
};
