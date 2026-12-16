import { expect, it } from 'vitest';
import { parseQuizzesFilter, toQuizzesRequest, toQuizzesSearchParams } from './quizzes-filter.model';

it('keeps grade filtering in both the browser URL and API request', () => {
	const filter = parseQuizzesFilter(new URLSearchParams('gradeId=12'));
	expect(toQuizzesSearchParams(filter).get('gradeId')).toBe('12');
	expect(toQuizzesRequest(filter).gradeId).toBe(12);
	expect(parseQuizzesFilter(new URLSearchParams('gradeId=-1')).gradeId).toBeUndefined();
});
