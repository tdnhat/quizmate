import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderHook, waitFor } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import { curriculumApi, curriculumKeys } from '@/features/curriculum';
import { useDiscoverSubjects } from './discover.queries';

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
		expect(client.getQueryData(curriculumKeys.subjectList(filter))).toMatchObject({ items: [] });
	} finally {
		unmount();
		list.mockRestore();
		client.clear();
	}
});
