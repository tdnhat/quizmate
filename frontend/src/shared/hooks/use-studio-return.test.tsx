import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createMemoryRouter, Link, RouterProvider, useLocation } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { useStudioReturn } from './use-studio-return';

function List({ ids }: { ids: number[] }) {
	const { search } = useLocation();
	const page = Number(new URLSearchParams(search).get('page'));
	const items = ids.slice((page - 1) * 2, page * 2).map((id) => ({ id }));
	const { remember, sourceKey } = useStudioReturn({ items, page, pageSize: 2, totalCount: ids.length }, false);
	return items.map(({ id }) => (
		<Link key={id} data-studio-row={id} to="/edit" state={{ sourceKey }} onClick={() => remember(id)}>
			Quiz {id}
		</Link>
	));
}

function Studio() {
	const { state } = useLocation();
	return <Link to="/list?status=Draft&page=2" state={{ studioReturnKey: state.sourceKey }}>Return</Link>;
}

describe('returning to a quiz list', () => {
	afterEach(() => { vi.restoreAllMocks(); });

	it('clamps a stale bookmarked page even without a pending Studio return', async () => {
		const router = createMemoryRouter(
			[{ path: '/list', element: <List ids={[1, 2]} /> }],
			{ initialEntries: ['/list?status=Draft&page=2'] },
		);
		render(<RouterProvider router={router} />);
		expect(await screen.findByText('Quiz 2')).toBeInTheDocument();
		expect(router.state.location.search).toBe('?status=Draft&page=1');
		expect(router.state.historyAction).toBe('REPLACE');
	});

	it('keeps the filter and focuses the preceding row when the last page disappears', async () => {
		const user = userEvent.setup();
		const ids = [1, 2, 3];
		const router = createMemoryRouter([
			{ path: '/list', element: <List ids={ids} /> },
			{ path: '/edit', element: <Studio /> },
		], { initialEntries: ['/list?status=Draft&page=2'] });
		vi.spyOn(HTMLElement.prototype, 'getClientRects').mockReturnValue([new DOMRect()] as unknown as DOMRectList);
		const scroll = vi.fn();
		const original = HTMLElement.prototype.scrollIntoView;
		HTMLElement.prototype.scrollIntoView = scroll;
		try {
			render(<RouterProvider router={router} />);
			await user.click(screen.getByText('Quiz 3'));
			ids.pop();
			await user.click(await screen.findByText('Return'));
			await waitFor(() => expect(screen.getByText('Quiz 2')).toHaveFocus());
			expect(router.state.location.search).toBe('?status=Draft&page=1');
			expect(scroll).toHaveBeenCalled();
		} finally {
			HTMLElement.prototype.scrollIntoView = original;
		}
	});
});
