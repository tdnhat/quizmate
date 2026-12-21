import type { QuestionType } from '@/shared/types/enums';

/** A question as the take and live screens show it: no correct answers, match options shuffled. */
export interface AnswerableQuestion {
 codeInput?:boolean;
	id: number;
	questionType: QuestionType | string;
	answers: { id: number; text: string }[];
	/** Right-hand texts of a matching question; empty for other types. */
	matchOptions: string[];
}

/** What a participant has entered for one question, before it becomes request fields. */
export type AnswerValue =
	| { kind: 'choice'; answerIds: number[] }
	| { kind: 'text'; text: string }
	| { kind: 'matching'; matches: Record<number, string> }
	| { kind: 'ordering'; answerIds: number[] };

/** The answer fields shared by `SubmitResultAnswerRequest` and `SubmitQuizSessionAnswerRequest`. */
export interface AnswerFields {
	answerId?: number;
	selectedAnswerIds?: number[];
	textAnswer?: string;
	matchingPairs?: { answerId: number; matchedText: string }[];
	orderedAnswerIds?: number[];
}
