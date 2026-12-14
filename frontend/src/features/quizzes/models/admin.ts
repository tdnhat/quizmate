import type { ResultResponse } from './response/result.response';
import type { ListQuizzesRequest } from './request/quiz-list-filter.request';
import { parseEntityId } from '@/lib/entity-id';
function readPageSize(params: URLSearchParams) {
	const size = params.get('pageSize');
	return size === '50' || size === '100' ? Number(size) : 20;
}
export function readPage(params: URLSearchParams) {
	const page = parseEntityId(params.get('page') ?? undefined);
	return page && page <= Math.floor(2147483647 / readPageSize(params)) ? page : 1;
}
export function resultFilter(params: URLSearchParams) {
	const source = params.get('source');
	const result = params.get('result');
	const sort = params.get('sort');
	return {
		page: readPage(params),
		pageSize: readPageSize(params),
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
		page: readPage(params),
		pageSize: readPageSize(params),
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
