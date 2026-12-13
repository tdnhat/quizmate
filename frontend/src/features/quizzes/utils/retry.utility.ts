import type { ResultResponse } from '../models/response/result.response';
import type { TakeQuizResponse } from '../models/response/quiz.response';
import { seededShuffle } from './answer-input.utility';
import { TAKE_QUIZ_MESSAGES as M } from '../configurations/messages.const';

export function missedQuestions(result: ResultResponse, userId: number | undefined) {
	if (
		!result.canRetryMissed ||
		!result.answersRevealed ||
		result.userId !== userId ||
		result.source !== 'Solo' ||
		result.assignmentId ||
		!result.quiz.publishedId
	)
		return [];
	const ids = new Set(
		result.resultAnswers
			.filter((answer) => answer.isCorrect === false)
			.map((answer) => answer.questionId),
	);
	return result.quiz.questions.filter((question) => ids.has(question.id));
}

export function retryQuiz(
	result: ResultResponse,
	userId: number | undefined,
): TakeQuizResponse | undefined {
	const missed = missedQuestions(result, userId);
	if (!missed.length) return;
	return {
		...result.quiz,
		title: M.retryTitle(result.quiz.title),
		questionCount: missed.length,
		questions: missed.map(
			({
				id,
				text,
				questionType,
				points,
				contentFormat,
				timeLimitSeconds,
				imageUrl,
				audioUrl,
				answers,
			}) => ({
				id,
				text,
				questionType,
				points,
				contentFormat,
				timeLimitSeconds,
				imageUrl,
				audioUrl,
				answers:
					questionType === 'FillInTheBlank'
						? []
						: answers.map((answer) => ({ id: answer.id, text: answer.text })),
				matchOptions:
					questionType === 'Matching'
						? seededShuffle(
								answers.flatMap((a) => (a.matchText === null ? [] : [a.matchText])),
								id,
							)
						: [],
			}),
		),
	};
}
