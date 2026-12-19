import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { notify } from '@/shared/notify';
import { UiGalleryPage } from './ui-gallery.page';

it('supports keyboard practice, retry and switching Aqua Pop samples', async () => {
	const user = userEvent.setup();
	render(
		<MemoryRouter initialEntries={['/__ui?tab=aqua']}>
			<UiGalleryPage />
		</MemoryRouter>,
	);
	const button = (name: string) => screen.getByRole('button', { name });
	expect(button('Kiểm tra')).toBeDisabled();
	button('1/4').focus();
	await user.keyboard(' ');
	expect(button('1/4')).toHaveAttribute('aria-pressed', 'true');
	button('Kiểm tra').focus();
	await user.keyboard('{Enter}');
	expect(await screen.findByText('Chưa đúng', { selector: 'p' })).toBeVisible();
	expect(button('Thử lại')).toHaveFocus();
	await user.keyboard('{Enter}');
	expect(screen.getByRole('heading', { name: 'Phân số nào bằng 0,75?' })).toHaveFocus();
	expect(button('Kiểm tra')).toBeDisabled();
	screen.getByRole('link', { name: 'Khám phá châu Á' }).focus();
	await user.keyboard('{Enter}');
	expect(await screen.findByRole('group', { name: /Thủ đô/ })).toHaveFocus();
	await user.click(button('Tokyo'));
	await user.click(button('Kiểm tra'));
	expect(await screen.findByText('Chuẩn rồi!')).toBeVisible();
	expect(screen.getByText('80 điểm')).toBeVisible();
});

it('keeps status labels readable and inline error recovery keyboard accessible', async () => {
	const user = userEvent.setup();
	render(
		<MemoryRouter initialEntries={['/__ui?tab=feedback']}>
			<UiGalleryPage />
		</MemoryRouter>,
	);
	for (const label of ['Draft', 'Published', 'Publish failed']) {
		const badge = screen.getByText(label).closest('[data-slot="badge"]');
		expect(badge).toBeVisible();
		expect(badge?.querySelector('svg')).toHaveAttribute('aria-hidden', 'true');
	}
	expect(screen.getByRole('alert')).toHaveTextContent('Failed to fetch records.');
	const info = vi.spyOn(notify, 'info').mockImplementation(() => {});
	const retry = within(screen.getByRole('alert')).getByRole('button');
	retry.focus();
	await user.keyboard('{Enter}');
	expect(info).toHaveBeenCalledWith('Retrying...');
	info.mockRestore();
	expect(retry).toHaveFocus();
});

describe('Gallery quiz list', () => {
	it('opens a named preview by keyboard, navigates and closes with Escape', async () => {
		const user = userEvent.setup();
		render(
			<MemoryRouter initialEntries={['/?tab=lists']}>
				<UiGalleryPage />
			</MemoryRouter>,
		);
		const preview = screen.getByRole('button', { name: 'Preview Science & Nature' });
		preview.focus();
		await user.keyboard('{Enter}');
		await screen.findByRole('dialog', { name: 'Science & Nature' });
		expect(screen.getByRole('button', { name: 'Previous' })).toBeDisabled();
		await user.click(screen.getByRole('button', { name: 'Next' }));
		expect(screen.getByRole('dialog', { name: 'World History' })).toBeInTheDocument();
		await user.keyboard('{Escape}');
		await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());

		await user.type(screen.getByLabelText('Search sample quizzes'), 'unmatched');
		expect(await screen.findByText('No matching quizzes')).toBeInTheDocument();
		await user.click(screen.getByRole('button', { name: 'Reset search and filters' }));
		expect(screen.getByRole('button', { name: 'Preview World History' })).toBeInTheDocument();
	});
});
