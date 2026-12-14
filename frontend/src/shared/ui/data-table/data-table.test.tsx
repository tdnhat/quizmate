import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { useMediaQuery } from '@/shared/hooks/use-media-query';
import { DataTable, type ColumnConfig } from './data-table';

vi.mock('@/shared/hooks/use-media-query', () => ({ useMediaQuery: vi.fn() }));

const row = { id: 7, title: 'World history', status: 'Pending', score: 'Not released' };
const columns: ColumnConfig<typeof row>[] = [
	{ key: 'title', header: 'Quiz', cardRole: 'title' },
	{ key: 'status', header: 'Status', cardRole: 'status' },
	{ key: 'score', header: 'Score' },
	{
		key: 'actions',
		header: 'Actions',
		cardRole: 'link',
		cell: (item) => <a href={'/results/' + item.id}>View result</a>,
	},
];
const props = { columns, rows: [row], getRowId: (item: typeof row) => item.id };

describe('DataTable', () => {
	it('retains metadata and actions for wide admin tables at tablet widths', () => {
		vi.mocked(useMediaQuery).mockImplementation((query) => query === '(max-width: 1023px)');
		render(<DataTable {...props} cardsBelow="lg" />);
		expect(screen.getByText(row.score)).toBeInTheDocument();
		expect(screen.getByRole('link')).toHaveAttribute('href', '/results/7');
	});
	it('keeps one focusable link and labelled metadata when a table becomes a list', async () => {
		const user = userEvent.setup();
		vi.mocked(useMediaQuery).mockReturnValue(false);
		const { rerender } = render(<DataTable {...props} />);
		expect(screen.getByRole('columnheader', { name: 'Score' })).toHaveAttribute('scope', 'col');
		expect(screen.getByRole('rowheader', { name: row.title })).toHaveAttribute('scope', 'row');
		vi.mocked(useMediaQuery).mockReturnValue(true);
		rerender(<DataTable {...props} />);
		expect(screen.queryByRole('table')).toBeNull();
		const item = screen.getByRole('listitem');
		expect(item).toHaveTextContent(row.title);
		expect(item).toHaveTextContent(row.status);
		expect(screen.getByRole('term')).toHaveTextContent('Score');
		expect(screen.getByRole('definition')).toHaveTextContent(row.score);
		const link = screen.getByRole('link', { name: 'View result' });
		expect(link).toHaveAttribute('href', '/results/7');
		await user.tab();
		expect(link).toHaveFocus();
	});
	it('announces desktop loading and leaves nested links independent of row actions', async () => {
		const user = userEvent.setup();
		const onRowClick = vi.fn();
		vi.mocked(useMediaQuery).mockReturnValue(false);
		const { rerender } = render(<DataTable {...props} isLoading />);
		expect(screen.getByRole('table')).toHaveAttribute('aria-busy', 'true');
		rerender(<DataTable {...props} onRowClick={onRowClick} />);
		const link = screen.getByRole('link');
		link.addEventListener('click', (e) => e.preventDefault());
		link.focus();
		await user.keyboard('{Enter}');
		expect(onRowClick).not.toHaveBeenCalled();
		screen.getByRole('rowheader').closest('tr')?.focus();
		await user.keyboard('{Enter}');
		expect(onRowClick).toHaveBeenCalledWith(row);
	});
	it('allows checkbox selection without opening the row', async () => {
		const user = userEvent.setup();
		const onRowClick = vi.fn();
		vi.mocked(useMediaQuery).mockReturnValue(false);
		const select = {
			key: 'select',
			header: 'Select',
			cell: () => <label><input type="checkbox" />Select attempt</label>,
		};
		render(<DataTable {...props} columns={[select, ...columns]} onRowClick={onRowClick} />);
		await user.click(screen.getByText('Select attempt'));
		expect(screen.getByRole('checkbox')).toBeChecked();
		expect(onRowClick).not.toHaveBeenCalled();
	});

	it('replaces phone skeletons with the supplied empty state', () => {
		vi.mocked(useMediaQuery).mockReturnValue(true);
		const { rerender } = render(<DataTable {...props} isLoading skeletonRows={2} />);
		expect(screen.getByRole('list')).toHaveAttribute('aria-busy', 'true');
		expect(screen.getAllByRole('listitem')).toHaveLength(2);
		expect(screen.queryByRole('link')).toBeNull();
		rerender(<DataTable {...props} rows={[]} empty={<p>No results</p>} />);
		expect(screen.getByText('No results')).toBeInTheDocument();
		expect(screen.queryByRole('list')).toBeNull();
	});
});
