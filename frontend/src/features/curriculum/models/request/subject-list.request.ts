import type { PagingParams } from '@/shared/types/paging';

/** `ListSubjectsRequest`. Without `isActive` the backend returns active subjects only. */
export interface ListSubjectsRequest extends PagingParams {
	discover?: boolean;
	search?: string;
	curriculumId?: number;
	gradeId?: number;
	isFeatured?: boolean;
	isActive?: boolean;
}

/** The `ListQuizzesRequest` fields a subject page sends to `quizzes/by-subject-slug/{slug}`. */
export interface SubjectQuizzesRequest extends PagingParams {
	search?: string;
	topicId?: number;
	difficulty?: string;
	isPublic?: boolean;
	sortBy?: string;
	isDescending?: boolean;
}
