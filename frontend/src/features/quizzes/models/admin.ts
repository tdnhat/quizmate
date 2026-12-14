import type { ResultResponse } from './response/result.response';
import type { ListQuizzesRequest } from './request/quiz-list-filter.request';
import { listPaging } from '@/shared/api/list-paging';

export function readPage(params: URLSearchParams) {
	return listPaging(params).page;
}
export function resultFilter(params: URLSearchParams) {
	const source = params.get('source');
	const result = params.get('result');
	const sort = params.get('sort');
	return {
		...listPaging(params),
		search: params.get('search')?.trim() || undefined,
		isPassed: result === 'passed' ? true : result === 'failed' ? false : undefined,
		source:
			source && ['Solo', 'Assignment', 'SmartPractice', 'Retry'].includes(source)
				? source
				: undefined,
		sortBy: sort === 'highest' || sort === 'lowest' ? 'score' : 'attemptedAt',
		isDescending: sort !== 'lowest' && sort !== 'oldest',
	};
}
export type ListAllResultsRequest = ReturnType<typeof resultFilter>;

export function managementFilter(params: URLSearchParams): ListQuizzesRequest {
	const status = params.get('status');
	const visibility = params.get('visibility');
	const sort = params.get('sort');
	const sortBy =
		sort === 'title' || sort === 'updatedAt' || sort === 'completions' ? sort : 'createdAt';
	return {
		...listPaging(params),
		search: params.get('search')?.trim() || undefined,
		status:
			status === 'Draft' || status === 'Published' || status === 'Archived'
				? status
				: undefined,
		isPublic: visibility === 'public' ? true : visibility === 'private' ? false : undefined,
		sortBy,
		isDescending: sortBy !== 'title',
	};
}
export function toResultRow(
	r: Pick<
		ResultResponse,
		| 'id'
		| 'userId'
		| 'studentDisplayName'
		| 'attemptedAt'
		| 'score'
		| 'maxScore'
		| 'source'
		| 'answersRevealed'
	> & { quiz: { title: string } },
) {
	return {
		id: r.id,
		userId: r.userId,
		studentDisplayName: r.studentDisplayName,
		title: r.quiz.title,
		source: r.source,
		attemptedAt: r.attemptedAt,
		grade: r.answersRevealed === true ? { score: r.score, maxScore: r.maxScore } : null,
	};
}
