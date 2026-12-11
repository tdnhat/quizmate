import { useQuery } from '@tanstack/react-query';
import { curriculumApi } from '@/features/curriculum';
import { quizzesApi } from '@/features/quizzes';
import { discoverKeys } from './discover.keys';

/** Featured subjects first; any active subjects when none is featured. */
export function useDiscoverSubjects() {
	return useQuery({
		queryKey: discoverKeys.subjects(),
		queryFn: async () => {
			const featured = await curriculumApi.listSubjects({ isFeatured: true, page: 1, pageSize: 6 });
			if (featured.items.length > 0) return featured.items;
			const all = await curriculumApi.listSubjects({ page: 1, pageSize: 6 });
			return all.items;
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
