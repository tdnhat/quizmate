import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { assignmentsApi } from '../api/assignments.api';
import { ASSIGNMENT_MESSAGES as M } from '../configurations/messages.const';
import AssignmentsContainer from './assignments.container';

vi.mock('@/shared/auth/use-session', () => ({ useSession: () => ({ user: { id: 7 } }) }));

function openList(query: string) {
	const mine = vi.spyOn(assignmentsApi, 'mine').mockResolvedValue({
		items: [], totalCount: 0, page: 1, pageSize: 20,
	});
	render(
		<QueryClientProvider client={new QueryClient()}>
			<MemoryRouter initialEntries={['/assignments?' + query]}>
				<AssignmentsContainer />
			</MemoryRouter>
		</QueryClientProvider>,
	);
	return mine;
}

describe('My assignments', () => {
	afterEach(() => vi.restoreAllMocks());

	it('restores URL filters and resets the page when the search changes', async () => {
		const user = userEvent.setup();
		const mine = openList('page=2&pageSize=50&search=Math&mode=Practice&status=Published');
		const filter = { page: 2, pageSize: 50, search: 'Math', mode: 'Practice', status: 'Published' };
		expect(await screen.findByText(M.noMatches)).toBeInTheDocument();
		expect(mine.mock.calls[0]?.[0]).toEqual(filter);
		await user.type(screen.getByLabelText(M.search), 's');
		await waitFor(() => expect(mine.mock.calls[1]?.[0]).toEqual({
			...filter, page: 1, search: 'Maths',
		}));
	});

	it('ignores unsupported URL values and shows the initial empty state', async () => {
		const mine = openList('page=-1&pageSize=12&mode=invalid&status=unknown');
		expect(await screen.findByText(M.empty)).toBeInTheDocument();
		expect(mine.mock.calls[0]?.[0]).toEqual({ page: 1, pageSize: 20 });
	});
});
