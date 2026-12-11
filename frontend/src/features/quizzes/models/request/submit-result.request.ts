export interface SubmitResultAnswerRequest {
	questionId: number;
	answerId: number;
}

export interface SubmitResultRequest {
	quizId: number;
	publishedId?: number | null;
	timeTaken: number;
	resultAnswers: SubmitResultAnswerRequest[];
}
