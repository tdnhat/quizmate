export const discoverKeys = {
	all: ['discover'] as const,
	categories: () => [...discoverKeys.all, 'categories'] as const,
	recommendedQuizzes: () => [...discoverKeys.all, 'recommended-quizzes'] as const,
};
