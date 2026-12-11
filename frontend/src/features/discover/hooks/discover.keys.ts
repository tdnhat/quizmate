export const discoverKeys = {
	all: ['discover'] as const,
	subjects: () => [...discoverKeys.all, 'subjects'] as const,
	recommendedQuizzes: () => [...discoverKeys.all, 'recommended-quizzes'] as const,
};
