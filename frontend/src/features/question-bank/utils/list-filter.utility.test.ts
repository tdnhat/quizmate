import { describe, expect, it } from 'vitest';
import { bankParams, bankSearch, readBankFilters } from './list-filter.utility';

describe('question bank URL', () => {
	it('preserves zero-valued filters and scoped searches across navigation', () => {
		const filter = {
			scope: 'public' as const,
			subjectId: 7,
			topicId: 9,
			questionType: 0,
			cognitiveLevel: 0,
			page: 2,
			pageSize: 50,
			search: 'capital',
			tag: 'cities',
		};
		expect(readBankFilters(bankParams(filter))).toEqual(filter);
	});

	it('drops invalid criteria and orphaned topics', () => {
		const params = new URLSearchParams('scope=invalid&topicId=9&pageSize=900&questionType=99');
		expect(readBankFilters(params)).toMatchObject({
			scope: 'all',
			pageSize: 20,
			topicId: undefined,
			questionType: undefined,
		});
	});

	it('only treats a trailing standalone hashtag as a tag', () => {
		expect(bankSearch('C# basics #syntax')).toEqual({ search: 'C# basics', tag: 'syntax' });
		expect(bankSearch('C#')).toEqual({ search: 'C#', tag: undefined });
	});
});
