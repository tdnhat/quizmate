import type { QuizSummaryResponse } from '@/features/quizzes';
import {
	CURRICULUM_ENDPOINTS,
	GRADE_ENDPOINTS,
	QUIZ_ENDPOINTS,
	SUBJECT_ENDPOINTS,
} from '@/config/api-endpoints';
import { buildQueryString } from '@/lib/query-string';
import { httpClient } from '@/shared/api/http-client';
import { normalizePagingParams } from '@/shared/api/paging';
import type { PagingResult } from '@/shared/types/paging';
import type {
	ListSubjectsRequest,
	SubjectQuizzesRequest,
} from '../models/request/subject-list.request';
import type {
	CurriculumResponse,
	GradeResponse,
	SubjectResponse,
	TopicResponse,
} from '../models/response/curriculum.response';

/** Curriculum reads are anonymous; topic lists also include the caller's own custom topics. */
export const curriculumApi = {
	async listCurriculums(): Promise<CurriculumResponse[]> {
		const response = await httpClient.get<CurriculumResponse[]>(CURRICULUM_ENDPOINTS.list, {
			authMode: 'none',
		});
		return response.data;
	},

	async listGrades(curriculumId: number): Promise<GradeResponse[]> {
		const response = await httpClient.get<GradeResponse[]>(
			CURRICULUM_ENDPOINTS.grades(curriculumId),
			{ authMode: 'none' },
		);
		return response.data;
	},

	async listGradeSubjects(gradeId: number): Promise<SubjectResponse[]> {
		const response = await httpClient.get<SubjectResponse[]>(
			GRADE_ENDPOINTS.subjects(gradeId),
			{ authMode: 'none' },
		);
		return response.data;
	},

	async listSubjects(filter: ListSubjectsRequest = {}): Promise<PagingResult<SubjectResponse>> {
		const paging = normalizePagingParams({ page: filter.page, pageSize: filter.pageSize });
		const qs = buildQueryString({
			search: filter.search?.trim() || undefined,
			discover: filter.discover,
			curriculumId: filter.curriculumId,
			gradeId: filter.gradeId,
			isFeatured: filter.isFeatured,
			isActive: filter.isActive,
			page: paging.page,
			pageSize: paging.pageSize,
		});
		const response = await httpClient.get<PagingResult<SubjectResponse>>(
			`${SUBJECT_ENDPOINTS.list}${qs}`,
		);
		return response.data;
	},

	async getSubjectById(id: number): Promise<SubjectResponse> {
		const response = await httpClient.get<SubjectResponse>(SUBJECT_ENDPOINTS.byId(id), {
			authMode: 'none',
		});
		return response.data;
	},

	async getSubjectBySlug(slug: string): Promise<SubjectResponse> {
		const response = await httpClient.get<SubjectResponse>(SUBJECT_ENDPOINTS.bySlug(slug), {
			authMode: 'none',
		});
		return response.data;
	},

	async listTopics(subjectId: number): Promise<TopicResponse[]> {
		const response = await httpClient.get<TopicResponse[]>(
			SUBJECT_ENDPOINTS.topics(subjectId),
		);
		return response.data;
	},

	async listSubjectQuizzes(
		slug: string,
		filter: SubjectQuizzesRequest = {},
	): Promise<PagingResult<QuizSummaryResponse>> {
		const paging = normalizePagingParams({ page: filter.page, pageSize: filter.pageSize });
		const qs = buildQueryString({
			search: filter.search?.trim() || undefined,
			topicId: filter.topicId,
			difficulty: filter.difficulty,
			isPublic: filter.isPublic,
			sortBy: filter.sortBy,
			isDescending: filter.isDescending,
			page: paging.page,
			pageSize: paging.pageSize,
		});
		const response = await httpClient.get<PagingResult<QuizSummaryResponse>>(
			`${QUIZ_ENDPOINTS.bySubjectSlug(slug)}${qs}`,
		);
		return response.data;
	},
};
