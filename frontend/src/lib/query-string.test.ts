import { describe, expect, it } from 'vitest';
import { buildQueryString } from './query-string';

describe('buildQueryString', () => {
	it('omits undefined, null, and empty string parameters', () => {
		expect(
			buildQueryString({
				search: '',
				page: 1,
				isActive: true,
				parentId: null,
				tag: undefined,
			}),
		).toBe('?page=1&isActive=true');
	});

	it('supports arrays and returns empty string when nothing remains', () => {
		expect(buildQueryString({ tag: ['a', 'b', ''] })).toBe('?tag=a&tag=b');
		expect(buildQueryString({ search: '' })).toBe('');
	});
});
