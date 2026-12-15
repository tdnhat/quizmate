import type {
	ListSubjectsRequest,
	SubjectQuizzesRequest,
} from '../models/request/subject-list.request';

export const curriculumKeys = {
	all: ['curriculum'] as const,
	gradeLists: () => [...curriculumKeys.all, 'grades'] as const,
	gradeSubjectLists: () => [...curriculumKeys.all, 'grade-subjects'] as const,
	subjectDetails: () => [...curriculumKeys.all, 'subject'] as const,
	subjectSlugs: () => [...curriculumKeys.all, 'subject-slug'] as const,
	topicLists: () => [...curriculumKeys.all, 'topics'] as const,
	curriculums: () => [...curriculumKeys.all, 'curriculums'] as const,
	grades: (curriculumId: number) => [...curriculumKeys.gradeLists(), curriculumId] as const,
	gradeSubjects: (gradeId: number) =>
		[...curriculumKeys.gradeSubjectLists(), gradeId] as const,
	subjects: () => [...curriculumKeys.all, 'subjects'] as const,
	subjectList: (filter: ListSubjectsRequest) => [...curriculumKeys.subjects(), filter] as const,
	subject: (id: number) => [...curriculumKeys.subjectDetails(), id] as const,
	subjectBySlug: (slug: string) => [...curriculumKeys.subjectSlugs(), slug] as const,
	topics: (subjectId: number) => [...curriculumKeys.topicLists(), subjectId] as const,
	subjectQuizzes: (slug: string, filter: SubjectQuizzesRequest) =>
		[...curriculumKeys.subjectBySlug(slug), 'quizzes', filter] as const,
};
