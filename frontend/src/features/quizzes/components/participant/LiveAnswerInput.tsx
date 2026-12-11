import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import { LiveAnswerSubmission } from "@/features/quizzes/api/sessionApi";
import { cn } from "@/lib/utils";
import { ArrowDown, ArrowUp } from "lucide-react";
import { QuestionAnswers } from "./QuestionAnswers";

interface LiveAnswerInputQuestion {
    questionType: string;
    answers: { id: number; text: string }[];
    matchOptions?: string[];
}

interface LiveAnswerInputProps {
    question: LiveAnswerInputQuestion;
    draft: LiveAnswerSubmission | null;
    disabled?: boolean;
    onChange: (draft: LiveAnswerSubmission) => void;
}

const optionClassName = (isSelected: boolean) =>
    cn(
        "w-full p-4 rounded-md border text-left transition",
        isSelected
            ? "border-primary bg-primary/10"
            : "border-border hover:border-primary/50 hover:bg-muted"
    );

/** The answer control for a live question, by its type; single choice and true/false keep the option buttons. */
export const LiveAnswerInput = ({ question, draft, disabled = false, onChange }: LiveAnswerInputProps) => {
    switch (question.questionType) {
        case "MultipleChoice": {
            const selected = draft?.selectedAnswerIds ?? [];
            const toggle = (answerId: number) =>
                onChange({
                    selectedAnswerIds: selected.includes(answerId)
                        ? selected.filter((id) => id !== answerId)
                        : [...selected, answerId],
                });

            return (
                <div className="space-y-3">
                    <p className="text-sm text-muted-foreground">Select every correct answer.</p>
                    {question.answers.map((answer) => (
                        <button
                            key={answer.id}
                            onClick={() => toggle(answer.id)}
                            disabled={disabled}
                            aria-pressed={selected.includes(answer.id)}
                            className={optionClassName(selected.includes(answer.id))}
                        >
                            {answer.text}
                        </button>
                    ))}
                </div>
            );
        }

        case "FillInTheBlank":
            return (
                <Input
                    value={draft?.textAnswer ?? ""}
                    onChange={(event) => onChange({ textAnswer: event.target.value })}
                    disabled={disabled}
                    placeholder="Type your answer"
                    className="p-4 h-auto text-base"
                />
            );

        case "Matching": {
            const pairs = draft?.matchingPairs ?? [];
            const matchedTextFor = (answerId: number) =>
                pairs.find((pair) => pair.answerId === answerId)?.matchedText ?? "";
            const setMatch = (answerId: number, matchedText: string) =>
                onChange({
                    matchingPairs: [
                        ...pairs.filter((pair) => pair.answerId !== answerId),
                        { answerId, matchedText },
                    ],
                });

            return (
                <div className="space-y-3">
                    {question.answers.map((answer) => (
                        <div key={answer.id} className="flex items-center gap-3">
                            <div className="flex-1 p-3 rounded-md border">{answer.text}</div>
                            <Select
                                value={matchedTextFor(answer.id)}
                                onValueChange={(value) => setMatch(answer.id, value)}
                                disabled={disabled}
                            >
                                <SelectTrigger className="flex-1">
                                    <SelectValue placeholder="Choose a match" />
                                </SelectTrigger>
                                <SelectContent>
                                    {(question.matchOptions ?? []).map((option) => (
                                        <SelectItem key={option} value={option}>
                                            {option}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>
                    ))}
                </div>
            );
        }

        case "Ordering": {
            // The server sends the items shuffled; that order is the starting answer.
            const order = draft?.orderedAnswerIds ?? question.answers.map((answer) => answer.id);
            const textById = new Map(question.answers.map((answer) => [answer.id, answer.text]));
            const move = (index: number, offset: number) => {
                const next = [...order];
                [next[index], next[index + offset]] = [next[index + offset], next[index]];
                onChange({ orderedAnswerIds: next });
            };

            return (
                <div className="space-y-3">
                    <p className="text-sm text-muted-foreground">Put the items in order, then submit.</p>
                    {order.map((answerId, index) => (
                        <div key={answerId} className="flex items-center gap-2 p-3 rounded-md border">
                            <span className="w-6 text-muted-foreground">{index + 1}.</span>
                            <span className="flex-1">{textById.get(answerId)}</span>
                            <Button
                                variant="ghost"
                                size="icon"
                                aria-label="Move up"
                                disabled={disabled || index === 0}
                                onClick={() => move(index, -1)}
                            >
                                <ArrowUp className="h-4 w-4" />
                            </Button>
                            <Button
                                variant="ghost"
                                size="icon"
                                aria-label="Move down"
                                disabled={disabled || index === order.length - 1}
                                onClick={() => move(index, 1)}
                            >
                                <ArrowDown className="h-4 w-4" />
                            </Button>
                        </div>
                    ))}
                    {!draft?.orderedAnswerIds && (
                        <Button
                            variant="outline"
                            className="w-full"
                            disabled={disabled}
                            onClick={() => onChange({ orderedAnswerIds: order })}
                        >
                            Keep this order
                        </Button>
                    )}
                </div>
            );
        }

        default:
            return (
                <QuestionAnswers
                    answers={question.answers}
                    selectedAnswerId={draft?.answerId}
                    disabled={disabled}
                    onSelectAnswer={(answerId) => onChange({ answerId })}
                />
            );
    }
};
