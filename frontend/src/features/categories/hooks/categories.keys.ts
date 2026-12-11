import type { ListQuizzesRequest } from '@/features/quizzes';

export const categoriesKeys = {
	all: ['categories'] as const,
	list: () => [...categoriesKeys.all, 'list'] as const,
	featured: () => [...categoriesKeys.all, 'featured'] as const,
	popular: () => [...categoriesKeys.all, 'popular'] as const,
	recentlyAdded: () => [...categoriesKeys.all, 'recently-added'] as const,
	detail: (slug: string) => [...categoriesKeys.all, 'detail', slug] as const,
	quizzes: (slug: string, filter: Omit<ListQuizzesRequest, 'categorySlug'>) =>
		[...categoriesKeys.detail(slug), 'quizzes', filter] as const,
};
