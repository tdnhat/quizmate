export const arcadeKeys = {
	all: ['arcade'] as const,
	treasure: () => [...arcadeKeys.all, 'treasure'] as const,
	topics: () => [...arcadeKeys.all, 'topics'] as const,
	topic: (id: number) => [...arcadeKeys.topics(), id] as const,
	session: (id: number) => [...arcadeKeys.all, 'session', id] as const,
	summary: (id: number) => [...arcadeKeys.all, 'summary', id] as const,
	history: (topicId?: number) => [...arcadeKeys.all, 'history', topicId ?? 'all'] as const,
};
