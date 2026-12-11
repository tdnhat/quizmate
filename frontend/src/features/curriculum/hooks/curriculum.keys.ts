import type {
	ListSubjectsRequest,
	SubjectQuizzesRequest,
} from '../models/request/subject-list.request';

export const curriculumKeys = {
	all: ['curriculum'] as const,
	curriculums: () => [...curriculumKeys.all, 'curriculums'] as const,
	grades: (curriculumId: number) => [...curriculumKeys.all, 'grades', curriculumId] as const,
	gradeSubjects: (gradeId: number) =>
		[...curriculumKeys.all, 'grade-subjects', gradeId] as const,
	subjects: () => [...curriculumKeys.all, 'subjects'] as const,
	subjectList: (filter: ListSubjectsRequest) => [...curriculumKeys.subjects(), filter] as const,
	subject: (id: number) => [...curriculumKeys.all, 'subject', id] as const,
	subjectBySlug: (slug: string) => [...curriculumKeys.all, 'subject-slug', slug] as const,
	topics: (subjectId: number) => [...curriculumKeys.all, 'topics', subjectId] as const,
	subjectQuizzes: (slug: string, filter: SubjectQuizzesRequest) =>
		[...curriculumKeys.subjectBySlug(slug), 'quizzes', filter] as const,
};
