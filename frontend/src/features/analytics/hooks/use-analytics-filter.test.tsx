import type { ReactNode } from 'react';
import { act, renderHook } from '@testing-library/react';
import { MemoryRouter, useNavigate, useSearchParams } from 'react-router-dom';
import { expect, it } from 'vitest';
import { useAnalyticsFilter } from './use-analytics-filter';

function openFilter(entry: string, subject?: number) {
	return renderHook(() => ({
		...useAnalyticsFilter(subject),
		params: useSearchParams()[0],
		navigate: useNavigate(),
	}), {
		wrapper: ({ children }: { children: ReactNode }) => (
			<MemoryRouter initialEntries={[entry]}>{children}</MemoryRouter>
		),
	}).result;
}

it('clears the topic and page on subject change, then restores them on Back', () => {
	const result = openFilter('/learning?subjectId=3&topicId=7&page=2&includeResolved=1');
	const original = { subjectId: 3, topicId: 7, page: 2, includeResolved: true };
	expect(result.current.filter).toEqual(original);
	act(() => result.current.update({ subjectId: 5 }));
	expect(result.current.filter).toEqual({ subjectId: 5, page: 1, includeResolved: true });
	expect(result.current.params.has('topicId')).toBe(false);
	act(() => { void result.current.navigate(-1); });
	expect(result.current.filter).toEqual(original);
});

it('distinguishes an explicit cleared selection from the classroom default', () => {
	const result = openFilter('/heatmap', 8);
	expect(result.current.filter.subjectId).toBe(8);
	act(() => result.current.update({ subjectId: undefined }));
	expect(result.current.filter.subjectId).toBeUndefined();
	expect(result.current.params.get('subjectId')).toBe('default');
});
