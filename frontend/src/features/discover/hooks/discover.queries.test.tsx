import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderHook, waitFor } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import { curriculumApi, curriculumKeys } from '@/features/curriculum';
import { quizzesApi, type QuizSummaryResponse } from '@/features/quizzes';
import { useDiscoverSubjects, useLearningSuggestions } from './discover.queries';

it('uses one curriculum query for grade, featured and general fallback', async () => {
	const client = new QueryClient();
	const filter = { discover: true, gradeId: 7, page: 1, pageSize: 6 };
	const list = vi.spyOn(curriculumApi, 'listSubjects').mockResolvedValue({
		items: [],
		page: 1,
		pageSize: 6,
		totalCount: 0,
	});
	const { result, unmount } = renderHook(() => useDiscoverSubjects(7), {
		wrapper: ({ children }) => (
			<QueryClientProvider client={client}>{children}</QueryClientProvider>
		),
	});
	try {
		await waitFor(() => expect(result.current.data).toEqual([]));
		expect(list).toHaveBeenCalledTimes(1);
		expect(list).toHaveBeenCalledWith(filter);
		expect(client.getQueryData(curriculumKeys.subjectList(filter))).toMatchObject({
			items: [],
		});
	} finally {
		unmount();
		list.mockRestore();
		client.clear();
	}
});

it('prioritizes favorites, deduplicates general practice and keeps every request grade-scoped', async () => {
	const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
	const list = vi.spyOn(quizzesApi, 'list').mockImplementation(async (filter) => {
		const ids = filter?.subjectId ? [2, 3] : [1, 2];
		return {
			items: ids.map((id) => ({ id, isPublic: true, status: 'Published' }) as QuizSummaryResponse),
			totalCount: 2,
			page: 1,
			pageSize: 6,
		};
	});
	const { result, unmount } = renderHook(() => useLearningSuggestions(5, [8]), {
		wrapper: ({ children }) => (
			<QueryClientProvider client={client}>{children}</QueryClientProvider>
		),
	});
	try {
		await waitFor(() => expect(result.current.items.map((quiz) => quiz.id)).toEqual([2, 3, 1]));
		expect(list).toHaveBeenCalledWith(expect.objectContaining({ gradeId: 5, subjectId: 8 }));
		expect(list.mock.calls.every(([filter]) => filter?.gradeId === 5 && filter.practiceOnly)).toBe(true);
	} finally {
		unmount();
		list.mockRestore();
		client.clear();
	}
});
