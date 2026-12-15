import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderHook, waitFor } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import { assignmentsApi } from '../api/assignments.api';
import type { Assignment } from '../models/response/assignment.response';
import { useUpcomingAssignments } from './use-upcoming-assignments';

vi.mock('@/shared/auth/use-session', () => ({ useSession: () => ({ user: { id: 1 } }) }));

it('requests just the first upcoming assignment even when more pages exist', async () => {
	const client = new QueryClient();
	const mine = vi.spyOn(assignmentsApi, 'mine').mockResolvedValue({
		items: [{ id: 7 } as Assignment],
		page: 1,
		pageSize: 1,
		totalCount: 201,
	});
	try {
		const { result } = renderHook(() => useUpcomingAssignments(true), {
			wrapper: ({ children }) => (
				<QueryClientProvider client={client}>{children}</QueryClientProvider>
			),
		});
		await waitFor(() => expect(result.current.data).toEqual([{ id: 7 }]));
		expect(mine).toHaveBeenCalledTimes(1);
		expect(mine).toHaveBeenCalledWith(
			{ page: 1, pageSize: 1, upcoming: true },
			expect.any(AbortSignal),
		);
	} finally {
		mine.mockRestore();
		client.clear();
	}
});
