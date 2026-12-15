import type { ListSubjectsRequest } from '@/features/curriculum';

export const curriculumManagementKeys = {
	all: ['curriculum-management'] as const,
	curriculums: () => [...curriculumManagementKeys.all, 'curriculums'] as const,
	gradeLists: () => [...curriculumManagementKeys.all, 'grades'] as const,
	grades: (id: number) => [...curriculumManagementKeys.gradeLists(), id] as const,
	level: (grade: boolean, id: number) =>
		[...curriculumManagementKeys.all, grade ? 'grade' : 'curriculum', id] as const,
	topic: (id: number) => [...curriculumManagementKeys.all, 'topic', id] as const,
	topicLists: () => [...curriculumManagementKeys.all, 'topics'] as const,
	subjectLists: () => [...curriculumManagementKeys.all, 'subjects'] as const,
	subjectList: (filter: ListSubjectsRequest) =>
		[...curriculumManagementKeys.subjectLists(), filter] as const,
	topics: (subjectId: number) => [...curriculumManagementKeys.topicLists(), subjectId] as const,
};
