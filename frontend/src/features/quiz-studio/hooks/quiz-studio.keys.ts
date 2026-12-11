export const quizStudioKeys = {
	all: ['quiz-studio'] as const,
	draft: (id: number) => [...quizStudioKeys.all, 'draft', id] as const,
};
