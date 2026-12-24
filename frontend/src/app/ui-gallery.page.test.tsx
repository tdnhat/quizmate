import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it, vi } from 'vitest';
import { UiGalleryPage } from './ui-gallery.page';
import { useMediaQuery } from '@/shared/hooks/use-media-query';

vi.mock('@/shared/hooks/use-media-query', () => ({ useMediaQuery: vi.fn(() => false) }));

it('shows the six light gallery sections and updates field validation', async () => {
	const user = userEvent.setup();
	render(<UiGalleryPage />);
	expect(screen.getAllByRole('heading', { level: 2 })).toHaveLength(6);
	expect(screen.getByRole('button', { name: 'Vô hiệu hóa' })).toBeDisabled();
	const field = screen.getByLabelText('Tên bộ đề');
	expect(field).toHaveAttribute('aria-invalid', 'true');
	await user.type(field, 'c');
	expect(field).toHaveAttribute('aria-invalid', 'false');
});

it('filters local examples and restores both rows', async () => {
	const user = userEvent.setup();
	render(<UiGalleryPage />);
	await user.type(screen.getByLabelText('Tìm bộ đề'), 'xyz');
	await user.click(screen.getByRole('button', { name: 'Xóa bộ lọc' }));
	expect(within(screen.getByRole('table')).getAllByRole('row')).toHaveLength(3);
});

it('uses mobile cards and opens the confirmation sheet', async () => {
	vi.mocked(useMediaQuery).mockReturnValue(true);
	try {
		const user = userEvent.setup();
		render(<UiGalleryPage />);
		expect(screen.queryByRole('table')).not.toBeInTheDocument();
		expect(screen.getAllByRole('button', { name: 'Chỉnh sửa' })).toHaveLength(2);
		await user.click(screen.getByRole('button', { name: 'Xác nhận xóa' }));
		expect(await screen.findByRole('dialog')).toBeVisible();
	} finally {
		vi.mocked(useMediaQuery).mockReturnValue(false);
	}
});
