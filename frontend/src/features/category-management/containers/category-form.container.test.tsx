import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiError } from '@/shared/api/api-error';
import { categoryManagementApi } from '../api/category-management.api';
import { CATEGORY_FORM_MESSAGES } from '../configurations/messages.const';
import { CategoryFormContainer } from './category-form.container';

function renderForm(onOpenChange = vi.fn()) {
	const queryClient = new QueryClient({
		defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
	});
	return render(
		<QueryClientProvider client={queryClient}>
			<CategoryFormContainer
				open
				editingCategory={null}
				rootCategories={[]}
				onOpenChange={onOpenChange}
			/>
		</QueryClientProvider>,
	);
}

describe('CategoryFormContainer', () => {
	beforeEach(() => {
		vi.restoreAllMocks();
	});

	it('shows required validation error when submitting empty name', async () => {
		const user = userEvent.setup();
		renderForm();

		await user.click(
			screen.getByRole('button', { name: CATEGORY_FORM_MESSAGES.createSubmit }),
		);

		expect(
			await screen.findByText(CATEGORY_FORM_MESSAGES.validation.nameRequired),
		).toBeInTheDocument();
	});

	it('maps 409 duplicate name error inline under the name field', async () => {
		const user = userEvent.setup();
		const onOpenChange = vi.fn();
		vi.spyOn(categoryManagementApi, 'create').mockRejectedValue(
			new ApiError({
				status: 409,
				title: 'Conflict',
				message: 'Category "Science" already exists.',
			}),
		);

		renderForm(onOpenChange);

		await user.type(screen.getByLabelText(/Name/i), 'Science');
		await user.click(
			screen.getByRole('button', { name: CATEGORY_FORM_MESSAGES.createSubmit }),
		);

		expect(
			await screen.findByText('Category "Science" already exists.'),
		).toBeInTheDocument();
		expect(onOpenChange).not.toHaveBeenCalledWith(false);
	});

	it('closes dialog after successful create', async () => {
		const user = userEvent.setup();
		const onOpenChange = vi.fn();
		vi.spyOn(categoryManagementApi, 'create').mockResolvedValue(101);

		renderForm(onOpenChange);

		await user.type(screen.getByLabelText(/Name/i), 'Geography');
		await user.click(
			screen.getByRole('button', { name: CATEGORY_FORM_MESSAGES.createSubmit }),
		);

		await waitFor(() => {
			expect(onOpenChange).toHaveBeenCalledWith(false);
		});
	});
});
