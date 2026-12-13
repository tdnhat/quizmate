import type { QuizSessionQuestionReportResponse } from '../models/response/quiz-session.response';
export function questionRate(
	q: Pick<
		QuizSessionQuestionReportResponse,
		'correctCount' | 'incorrectCount' | 'unansweredCount'
	>,
) {
	const total = q.correctCount + q.incorrectCount + q.unansweredCount;
	const rate = total ? (100 * q.correctCount) / total : null;
	return { total, rate, needsReview: rate !== null && rate < 35 };
}
