import { useQuery } from '@tanstack/react-query';
import { categoriesApi } from '@/features/categories';
import { quizzesApi } from '@/features/quizzes';
import { discoverKeys } from './discover.keys';

export function useDiscoverCategories() {
	return useQuery({
		queryKey: discoverKeys.categories(),
		queryFn: async () => {
			const featured = await categoriesApi.listFeatured();
			if (featured.length > 0) return featured.slice(0, 6);
			const all = await categoriesApi.listAll();
			return all.slice(0, 6);
		},
	});
}

export function useRecommendedQuizzes() {
	return useQuery({
		queryKey: discoverKeys.recommendedQuizzes(),
		queryFn: () =>
			quizzesApi.list({
				page: 1,
				pageSize: 6,
				isPublic: true,
				sortBy: 'completions',
				isDescending: true,
			}),
	});
}
