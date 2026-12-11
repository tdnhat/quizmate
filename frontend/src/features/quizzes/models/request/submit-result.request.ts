import type { AnswerFields } from '../view/answer-input.model';

/** `SubmitResultAnswerRequest`: send the field that matches the question type. */
export interface SubmitResultAnswerRequest extends AnswerFields {
	questionId: number;
}

export interface SubmitResultRequest {
	quizId: number;
	publishedId?: number | null;
	timeTaken: number;
	resultAnswers: SubmitResultAnswerRequest[];
}
