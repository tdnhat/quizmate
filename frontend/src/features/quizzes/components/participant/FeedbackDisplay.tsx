import { cn, formatPoints } from "@/lib/utils";

interface AnswerFeedback {
    isCorrect?: boolean;
    timedOut?: boolean;
    points?: number;
    basePoints?: number;
    timeBonus?: number;
    timeTaken?: number;
}

interface FeedbackDisplayProps {
    feedback: AnswerFeedback;
    selectedAnswerId?: number;
}

export const FeedbackDisplay = ({ feedback, selectedAnswerId }: FeedbackDisplayProps) => {
    return (
        <div
            className={cn(
                "p-4 rounded-md text-center font-medium",
                feedback.timedOut
                    ? "bg-amber-100 text-amber-800"
                    : feedback.isCorrect
                        ? "bg-green-100 text-green-800"
                        : (feedback.points ?? 0) > 0
                            ? "bg-amber-100 text-amber-800"
                            : "bg-red-100 text-red-800"
            )}
        >
            <p className="text-lg font-bold">
                {feedback.timedOut
                    ? "Time's Up!"
                    : feedback.isCorrect
                        ? "Correct!"
                        : (feedback.points ?? 0) > 0
                            ? "Partially correct"
                            : "Incorrect"}
            </p>

            {feedback.timedOut && !selectedAnswerId ? (
                <p>You didn't select an answer in time.</p>
            ) : (
                <>
                    <p>You earned {formatPoints(feedback.points)} points</p>
                    {feedback.isCorrect && feedback.timeBonus && feedback.timeBonus > 0 && (
                        <p className="text-sm mt-1">
                            (Base: {formatPoints(feedback.basePoints)} + Time Bonus: {formatPoints(feedback.timeBonus)})
                        </p>
                    )}
                </>
            )}

            {feedback.timeTaken !== undefined && !feedback.timedOut && (
                <p className="text-sm mt-1">
                    Answered in {feedback.timeTaken.toFixed(1)} seconds
                </p>
            )}
        </div>
    );
}; 