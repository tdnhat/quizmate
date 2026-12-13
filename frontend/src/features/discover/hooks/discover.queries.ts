import { useQuery } from '@tanstack/react-query';
import { curriculumApi } from '@/features/curriculum';
import { quizzesApi } from '@/features/quizzes';
import { quizSessionsApi } from '@/features/quiz-sessions';
import { libraryKeys } from '@/features/library';
import { discoverKeys } from './discover.keys';

/** Featured subjects first; any active subjects when none is featured. */
export function useDiscoverSubjects(grade?: number | null) {
	return useQuery({
		queryKey: discoverKeys.subjects(grade),
		queryFn: async () => {
			if (grade) {
				const subjects = await curriculumApi.listSubjects({
					gradeId: grade,
					page: 1,
					pageSize: 6,
				});
				if (subjects.items.length) return subjects.items;
			}
			const featured = await curriculumApi.listSubjects({
				isFeatured: true,
				page: 1,
				pageSize: 6,
			});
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

export function useOpenRooms(enabled: boolean) {
	return useQuery({
		queryKey: libraryKeys.sessions(),
		queryFn: () => quizSessionsApi.listMine(),
		enabled,
		meta: { skipGlobalError: true },
		select: (rooms) =>
			rooms
				.filter((room) => room.status === 'Waiting' || room.status === 'Active')
				.slice(0, 3),
	});
}
