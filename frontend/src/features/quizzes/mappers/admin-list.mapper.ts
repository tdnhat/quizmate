import type { ListAllResultsRequest } from '../models/request/list-all-results.request';
import type { ListQuizzesRequest } from '../models/request/quiz-list-filter.request';
import type { ResultSummaryResponse } from '../models/response/result.response';
import { listPaging } from '@/shared/api/list-paging';

export function readPage(params: URLSearchParams) {
	return listPaging(params).page;
}
/** Admin results filter from the page's URL; unknown values fall back to the defaults. */
export function resultFilter(params: URLSearchParams): ListAllResultsRequest {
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

/** Admin quiz management filter from the page's URL. */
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
/** One admin results row; the grade stays hidden until the attempt's answers are revealed. */
export function toResultRow(
	result: Partial<Pick<ResultSummaryResponse, 'isPassed'>> &
		Pick<
			ResultSummaryResponse,
			| 'id'
			| 'userId'
			| 'studentDisplayName'
			| 'quizTitle'
			| 'attemptedAt'
			| 'score'
			| 'maxScore'
			| 'source'
			| 'answersRevealed'
			| 'scoreOnly'
		>,
) {
	return {
		id: result.id,
		userId: result.userId,
		studentDisplayName: result.studentDisplayName,
		title: result.quizTitle,
		...(result.answersRevealed || result.scoreOnly ? { isPassed: result.isPassed } : {}),
		source: result.source,
		attemptedAt: result.attemptedAt,
		grade:
			result.answersRevealed === true || result.scoreOnly === true
				? { score: result.score, maxScore: result.maxScore }
				: null,
	};
}
