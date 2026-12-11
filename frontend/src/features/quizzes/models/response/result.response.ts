import type { QuizResponse } from './quiz.response';

export interface ResultAnswerResponse {
	id: number;
	resultId: number;
	questionId: number;
	answerId: number;
	isCorrect: boolean;
	earnedPoints: number;
}

export interface ResultResponse {
	id: number;
	quiz: QuizResponse;
	userId: number;
	score: number;
	maxScore: number;
	correctAnswersCount: number;
	incorrectAnswersCount: number;
	unansweredCount: number;
	isPassed: boolean;
	passRate: number;
	attemptedAt: string;
	timeTaken: number;
	resultAnswers: ResultAnswerResponse[];
}
