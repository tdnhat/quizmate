import { render } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import { Pagination } from './pagination';

it.each([true, false])('hides empty pagination and restores controls (compact=%s)', (compact) => {
	const props = { page: 1, pageSize: 20, compact, onPageChange: vi.fn(), onPageSizeChange: vi.fn() };
	const view = render(<Pagination {...props} totalCount={0} />);
	expect(view.container).toBeEmptyDOMElement();
	view.rerender(<Pagination {...props} totalCount={21} />);
	expect(view.getAllByRole('button').length).toBeGreaterThan(0);
});
