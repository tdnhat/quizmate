import { cn } from "@/lib/utils";
import { CheckCircle, XCircle } from "lucide-react";

interface LiveAnswer {
    id: number;
    text: string;
}

interface QuestionAnswersProps {
    answers: LiveAnswer[];
    selectedAnswerId?: number;
    disabled?: boolean;
    showFeedback?: boolean;
    isCorrect?: boolean;
    onSelectAnswer: (answerId: number) => void;
}

export const QuestionAnswers = ({
    answers,
    selectedAnswerId,
    disabled = false,
    showFeedback = false,
    isCorrect = false,
    onSelectAnswer,
}: QuestionAnswersProps) => {
    // For active question
    if (!showFeedback) {
        return (
            <div className="space-y-3">
                {answers.map((answer) => (
                    <button
                        key={answer.id}
                        onClick={() => onSelectAnswer(answer.id)}
                        disabled={disabled}
                        className={cn(
                            "w-full p-4 rounded-md border text-left transition",
                            selectedAnswerId === answer.id
                                ? "border-primary bg-primary/10"
                                : "border-border hover:border-primary/50 hover:bg-muted"
                        )}
                    >
                        {answer.text}
                    </button>
                ))}
            </div>
        );
    }
    
    // For feedback display
    return (
        <div className="space-y-2">
            {answers.map((answer) => {
                // Determine if this is the selected answer
                const isSelectedAnswer = selectedAnswerId === answer.id;
                
                let answerClassName = "p-3 rounded-md border";
                
                if (isSelectedAnswer && isCorrect) {
                    // Selected and correct
                    answerClassName += " bg-green-50 border-green-300";
                } else if (isSelectedAnswer && !isCorrect) {
                    // Selected but wrong
                    answerClassName += " bg-red-50 border-red-300";
                } else {
                    // Not selected
                    answerClassName += " border-gray-200";
                }
                
                return (
                    <div key={answer.id} className={answerClassName}>
                        <div className="flex items-center">
                            <div className="flex-shrink-0 mr-2">
                                {isSelectedAnswer && isCorrect && (
                                    <CheckCircle className="h-4 w-4 text-green-600" />
                                )}
                                {isSelectedAnswer && !isCorrect && (
                                    <XCircle className="h-4 w-4 text-red-600" />
                                )}
                            </div>
                            <div className="flex-grow">
                                {answer.text}
                            </div>
                        </div>
                    </div>
                );
            })}
        </div>
    );
}; 