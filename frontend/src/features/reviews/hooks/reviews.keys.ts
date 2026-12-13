export const reviewsKeys = {
	all: ['reviews'] as const,
	byQuiz: (quizId: number) => [...reviewsKeys.all, quizId] as const,
	list: (quizId: number, page: number) => [...reviewsKeys.byQuiz(quizId), 'list', page] as const,
	detail: (quizId: number, reviewId: number, user: number) =>
		[...reviewsKeys.byQuiz(quizId), 'detail', reviewId, user] as const,
	summary: (quizId: number) => [...reviewsKeys.byQuiz(quizId), 'summary'] as const,
};
