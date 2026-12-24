import { useQueries, useQuery } from '@tanstack/react-query';
import { curriculumApi, curriculumKeys } from '@/features/curriculum';
import { quizSessionsApi } from '@/features/quiz-sessions';
import { quizzesApi, quizzesKeys, type QuizSummaryResponse } from '@/features/quizzes';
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
			rooms.filter((room) => room.status === 'Waiting' || room.status === 'Active'),
	});
}

export function useLearningSuggestions(
	gradeId?: number,
	favoriteIds: number[] = [],
	weak?: { topicId: number; subjectId: number },
	userId?: number,
) {
	const subjects = [...new Set([...(weak ? [weak.subjectId] : []), ...favoriteIds])].slice(0, 3);
	const scopes = [
		...(weak ? [{ subjectId: weak.subjectId, topicId: weak.topicId }] : []),
		...subjects.map((subjectId) => ({ subjectId })),
		{},
	];
	const queries = useQueries({
		queries: scopes.map((scope) => {
			const filter = {
				gradeId,
				...scope,
				page: 1,
				pageSize: 'subjectId' in scope ? 3 : 8,
				isPublic: true,
				practiceOnly: true,
				sortBy: 'createdAt',
				isDescending: true,
			};
			return {
				queryKey: [...quizzesKeys.list(filter), 'suggestions', userId],
				queryFn: () => quizzesApi.list(filter),
				meta: { skipGlobalError: true },
				staleTime: 0,
				refetchOnWindowFocus: true,
			};
		}),
	});
	const items = new Map<number, QuizSummaryResponse>();
	for (const query of queries) {
		if (query.isError || query.isFetching) continue;
		for (const quiz of query.data?.items ?? []) {
			if (
				quiz.isPublic &&
				quiz.status === 'Published' &&
				!quiz.examSettings &&
				!items.has(quiz.id)
			)
				items.set(quiz.id, quiz);
		}
	}
	return {
		items: [...items.values()].slice(0, 8),
		weakMatch:
			!!weak &&
			!queries[0]?.isError &&
			!queries[0]?.isFetching &&
			queries[0]?.data?.items.some((quiz) => items.has(quiz.id)),
		isLoading: !items.size && queries.some((q) => q.isFetching),
		isError: !items.size && queries.some((q) => q.isError),
		retry: () =>
			queries.forEach((query) => {
				if (query.isError) void query.refetch();
			}),
	};
}
