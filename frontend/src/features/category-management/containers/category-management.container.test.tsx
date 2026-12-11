import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { categoryManagementApi } from '../api/category-management.api';
import {
	CATEGORY_DELETE_MESSAGES,
	CATEGORY_LIST_MESSAGES,
} from '../configurations/messages.const';
import type { CategoryResponse } from '../models/response/category.response';
import { CategoryManagementContainer } from './category-management.container';

vi.mock('@/shared/ui/select', async () => {
	const React = await import('react');
	interface SelectCtx {
		value?: string;
		onValueChange?: (value: string) => void;
		disabled?: boolean;
	}
	const Ctx = React.createContext<SelectCtx>({});
	return {
		Select: ({
			value,
			onValueChange,
			disabled,
			children,
		}: React.PropsWithChildren<SelectCtx>) => (
			<Ctx.Provider value={{ value, onValueChange, disabled }}>{children}</Ctx.Provider>
		),
		SelectTrigger: ({
			'aria-label': ariaLabel,
		}: React.PropsWithChildren<{ 'aria-label'?: string }>) => {
			const ctx = React.useContext(Ctx);
			return (
				<select
					aria-label={ariaLabel}
					value={ctx.value ?? ''}
					disabled={ctx.disabled}
					onChange={(e) => ctx.onValueChange?.(e.target.value)}
				>
					<option value="" />
				</select>
			);
		},
		SelectValue: () => null,
		SelectContent: ({ children }: React.PropsWithChildren) => <>{children}</>,
		SelectItem: ({ value, children }: React.PropsWithChildren<{ value: string }>) => {
			const ctx = React.useContext(Ctx);
			return (
				<button type="button" role="option" onClick={() => ctx.onValueChange?.(value)}>
					{children}
				</button>
			);
		},
	};
});

const SAMPLE_CATEGORIES: CategoryResponse[] = [
	{
		id: 1,
		name: 'Science',
		slug: 'science',
		colorPreset: 'blue',
		image: '',
		description: '',
		icon: null,
		parentCategoryId: null,
		parentCategoryName: null,
		displayOrder: 0,
		quizCount: 3,
		totalQuizCount: 3,
		requiresQuizReassignment: true,
		isFeatured: false,
		isActive: true,
		createdAt: '2026-12-01T00:00:00Z',
	},
	{
		id: 2,
		name: 'General',
		slug: 'general',
		colorPreset: 'slate',
		image: '',
		description: '',
		icon: null,
		parentCategoryId: null,
		parentCategoryName: null,
		displayOrder: 1,
		quizCount: 0,
		totalQuizCount: 0,
		requiresQuizReassignment: false,
		isFeatured: false,
		isActive: true,
		createdAt: '2026-12-01T00:00:00Z',
	},
];

function renderPage() {
	const queryClient = new QueryClient({
		defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
	});
	return render(
		<QueryClientProvider client={queryClient}>
			<MemoryRouter initialEntries={['/admin/categories']}>
				<CategoryManagementContainer />
			</MemoryRouter>
		</QueryClientProvider>,
	);
}

describe('CategoryManagementContainer', () => {
	beforeEach(() => {
		vi.restoreAllMocks();
		vi.spyOn(categoryManagementApi, 'listManagement').mockResolvedValue({
			items: SAMPLE_CATEGORIES,
			totalCount: 2,
			page: 1,
			pageSize: 15,
		});
		vi.spyOn(categoryManagementApi, 'listActive').mockResolvedValue(SAMPLE_CATEGORIES);
	});

	it('requires replacement selection and keeps delete dialog open until request resolves', async () => {
		const user = userEvent.setup();
		let resolveDelete!: () => void;
		const deleteSpy = vi.spyOn(categoryManagementApi, 'remove').mockImplementation(
			() =>
				new Promise<void>((resolve) => {
					resolveDelete = resolve;
				}),
		);

		renderPage();

		const actionsButton = await screen.findByRole('button', {
			name: CATEGORY_LIST_MESSAGES.rowActionsAriaLabel('Science'),
		});
		await user.click(actionsButton);
		await user.click(
			screen.getByRole('menuitem', { name: CATEGORY_LIST_MESSAGES.actions.delete }),
		);

		const confirmButton = await screen.findByRole('button', {
			name: CATEGORY_DELETE_MESSAGES.confirmButton,
		});
		expect(confirmButton).toHaveAttribute('aria-disabled', 'true');

		await user.click(await screen.findByRole('option', { name: 'General' }));

		expect(confirmButton).not.toHaveAttribute('aria-disabled', 'true');
		await user.click(confirmButton);

		expect(deleteSpy).toHaveBeenCalledWith(1, 2);
		expect(
			screen.getByRole('alertdialog'),
		).toBeInTheDocument();

		resolveDelete();

		await waitFor(() => {
			expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();
		});
	});
});
