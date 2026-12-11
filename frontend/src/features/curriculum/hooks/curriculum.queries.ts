import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { curriculumApi } from '../api/curriculum.api';
import type {
	ListSubjectsRequest,
	SubjectQuizzesRequest,
} from '../models/request/subject-list.request';
import { curriculumKeys } from './curriculum.keys';

export function useCurriculums() {
	return useQuery({
		queryKey: curriculumKeys.curriculums(),
		queryFn: () => curriculumApi.listCurriculums(),
		staleTime: 5 * 60_000,
	});
}

export function useGrades(curriculumId: number | undefined) {
	return useQuery({
		queryKey: curriculumKeys.grades(curriculumId ?? 0),
		queryFn: () => curriculumApi.listGrades(curriculumId!),
		enabled: Boolean(curriculumId),
		staleTime: 5 * 60_000,
	});
}

export function useGradeSubjects(gradeId: number | undefined) {
	return useQuery({
		queryKey: curriculumKeys.gradeSubjects(gradeId ?? 0),
		queryFn: () => curriculumApi.listGradeSubjects(gradeId!),
		enabled: Boolean(gradeId),
	});
}

export function useSubjects(filter: ListSubjectsRequest, enabled = true) {
	return useQuery({
		queryKey: curriculumKeys.subjectList(filter),
		queryFn: () => curriculumApi.listSubjects(filter),
		placeholderData: keepPreviousData,
		enabled,
	});
}

export function useSubject(id: number | undefined) {
	return useQuery({
		queryKey: curriculumKeys.subject(id ?? 0),
		queryFn: () => curriculumApi.getSubjectById(id!),
		enabled: Boolean(id),
	});
}

export function useSubjectBySlug(slug: string) {
	return useQuery({
		queryKey: curriculumKeys.subjectBySlug(slug),
		queryFn: () => curriculumApi.getSubjectBySlug(slug),
		enabled: Boolean(slug),
	});
}

export function useTopics(subjectId: number | undefined) {
	return useQuery({
		queryKey: curriculumKeys.topics(subjectId ?? 0),
		queryFn: () => curriculumApi.listTopics(subjectId!),
		enabled: Boolean(subjectId),
	});
}

export function useSubjectQuizzes(slug: string, filter: SubjectQuizzesRequest) {
	return useQuery({
		queryKey: curriculumKeys.subjectQuizzes(slug, filter),
		queryFn: () => curriculumApi.listSubjectQuizzes(slug, filter),
		enabled: Boolean(slug),
		placeholderData: keepPreviousData,
	});
}
