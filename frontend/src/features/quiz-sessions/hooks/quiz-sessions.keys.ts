export const quizSessionsKeys = {
	all: ['quiz-sessions'] as const,
	byJoinCode: (code: string) => [...quizSessionsKeys.all, 'join-code', code] as const,
	detail: (id: number) => [...quizSessionsKeys.all, 'detail', id] as const,
	results: (id: number) => [...quizSessionsKeys.all, 'results', id] as const,
	report: (id: number) => [...quizSessionsKeys.all, 'report', id] as const,
	answerKey: (id: number, questionId: number) =>
		[...quizSessionsKeys.all, 'answer-key', id, questionId] as const,
};
