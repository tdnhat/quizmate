import { useQuery } from '@tanstack/react-query';
import { curriculumApi, curriculumKeys } from '@/features/curriculum';
import { quizSessionsApi } from '@/features/quiz-sessions';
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
