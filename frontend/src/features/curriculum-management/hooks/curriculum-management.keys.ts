import type { ListSubjectsRequest } from '@/features/curriculum';

export const curriculumManagementKeys = {
	all: ['curriculum-management'] as const,
	subjectLists: () => [...curriculumManagementKeys.all, 'subjects'] as const,
	subjectList: (filter: ListSubjectsRequest) =>
		[...curriculumManagementKeys.subjectLists(), filter] as const,
	topics: (subjectId: number) => [...curriculumManagementKeys.all, 'topics', subjectId] as const,
};
