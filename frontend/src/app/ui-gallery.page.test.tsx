import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { UiGalleryPage } from './ui-gallery.page';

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
