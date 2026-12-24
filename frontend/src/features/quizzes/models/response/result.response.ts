import type { QuizResponse } from './quiz.response';

export interface ResultAnswerResponse {
	id: number;
	resultId: number;
	questionId: number;
	/** Set for single-choice and true/false answers only. */
	answerId: number | null;
	/** JSON written by the grader; read it with `parseSubmittedPayload`. */
	submittedPayload: string;
	isCorrect: boolean | null;
	/** Fractional with partial credit. */
	earnedPoints: number | null;
}

export interface ResultResponse {
	id: number;
	quiz: QuizResponse;
	userId: number;
	studentDisplayName?: string | null;
	source: string;
	retryOfResultId?: number | null;
	canRetryMissed?: boolean;
	canRetake?: boolean;
	attemptsUsed?: number | null;
	attemptLimit?: number | null;
	assignmentId: number | null;
	score: number;
	maxScore: number;
	correctAnswersCount: number;
	incorrectAnswersCount: number;
	unansweredCount: number;
	isPassed: boolean;
	passRate: number;
	attemptedAt: string;
	timeTaken: number;
	/** False while an assignment keeps the correct answers hidden. */
	answersRevealed: boolean;
	attemptOrderKnown?: boolean;
	scoreOnly?: boolean;
	resultAnswers: ResultAnswerResponse[];
}

/** A row of a result list (`GET results`, `GET results/mine`): totals without the quiz or the answers. */
export interface ResultSummaryResponse {
	id: number;
	quizId: number;
	/** The title of the version the attempt was graded against. */
	quizTitle: string;
	userId: number;
	studentDisplayName?: string | null;
	source: string;
	retryOfResultId?: number | null;
	canRetryMissed?: boolean;
	assignmentId: number | null;
	score: number;
	maxScore: number;
	correctAnswersCount: number;
	incorrectAnswersCount: number;
	unansweredCount: number;
	isPassed: boolean;
	passRate: number;
	attemptedAt: string;
	timeTaken: number;
	/** False while an assignment keeps the correct answers hidden; the totals are zero then. */
	answersRevealed: boolean;
	scoreOnly?: boolean;
}
