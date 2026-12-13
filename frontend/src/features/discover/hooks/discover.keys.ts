export const discoverKeys = {
	all: ['discover'] as const,
	subjects: (grade?: number | null) => [...discoverKeys.all, 'subjects', grade] as const,
	recommendedQuizzes: () => [...discoverKeys.all, 'recommended-quizzes'] as const,
};
