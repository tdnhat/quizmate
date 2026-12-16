import { useQueries, useQuery } from '@tanstack/react-query';
import { curriculumApi, curriculumKeys } from '@/features/curriculum';
import { quizSessionsApi } from '@/features/quiz-sessions';
import {
	quizzesApi,
	quizzesKeys,
	usePopularQuizzes,
	type QuizSummaryResponse,
} from '@/features/quizzes';
import { libraryKeys } from '@/features/library';

export function useDiscoverSubjects(grade?: number | null) {
	const filter = { discover: true, gradeId: grade ?? undefined, page: 1, pageSize: 6 };
	return useQuery({
		queryKey: curriculumKeys.subjectList(filter),
		queryFn: () => curriculumApi.listSubjects(filter),
		select: (page) => page.items,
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

export function useLearningSuggestions(gradeId?: number, favoriteIds: number[] = []) {
	const popular = usePopularQuizzes(gradeId);
	const favorites = useQueries({
		queries: (gradeId ? favoriteIds.slice(0, 3) : []).map((subjectId) => {
			const filter = {
				gradeId,
				subjectId,
				page: 1,
				pageSize: 3,
				isPublic: true,
				sortBy: 'createdAt',
				isDescending: true,
			};
			return {
				queryKey: quizzesKeys.list(filter),
				queryFn: () => quizzesApi.list(filter),
				meta: { skipGlobalError: true },
			};
		}),
	});
	const items = new Map<number, QuizSummaryResponse>();
	for (let index = 0; index < 3; index++) {
		for (const result of favorites) {
			const quiz = result.data?.items[index];
			if (quiz) items.set(quiz.id, quiz);
		}
	}
	for (const quiz of popular.data?.items ?? []) items.set(quiz.id, quiz);
	const queries = [popular, ...favorites];
	return {
		items: [...items.values()].slice(0, 6),
		isLoading: !items.size && queries.some((q) => q.isLoading),
		isError: !items.size && queries.some((q) => q.isError),
		retry: () =>
			queries.forEach((q) => {
				if (q.isError) void q.refetch();
			}),
	};
}
