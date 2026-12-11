import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { categoriesApi } from '@/features/categories';
import { ApiError } from '@/shared/api/api-error';
import { quizStudioApi } from '../api/quiz-studio.api';
import { QUIZ_STUDIO_MESSAGES } from '../configurations/messages.const';
import { QuizStudioContainer } from './quiz-studio.container';

vi.mock('@/shared/ui/select', async () => {
	const React = await import('react');
	interface SelectCtx {
		value?: string;
		onValueChange?: (value: string) => void;
	}
	const Ctx = React.createContext<SelectCtx>({});
	return {
		Select: ({
			value,
			onValueChange,
			children,
		}: React.PropsWithChildren<SelectCtx>) => (
			<Ctx.Provider value={{ value, onValueChange }}>{children}</Ctx.Provider>
		),
		SelectTrigger: ({ id }: React.PropsWithChildren<{ id?: string }>) => {
			const ctx = React.useContext(Ctx);
			return (
				<select
					id={id}
					value={ctx.value ?? ''}
					onChange={(e) => ctx.onValueChange?.(e.target.value)}
				>
					<option value="1">Science</option>
					<option value="Beginner">Beginner</option>
					<option value="SingleChoice">SingleChoice</option>
				</select>
			);
		},
		SelectValue: () => null,
		SelectContent: ({ children }: React.PropsWithChildren) => <>{children}</>,
		SelectItem: ({ value, children }: React.PropsWithChildren<{ value: string }>) => (
			<option value={value}>{children}</option>
		),
	};
});

function renderEditStudio() {
	const queryClient = new QueryClient({
		defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
	});
	return render(
		<QueryClientProvider client={queryClient}>
			<MemoryRouter initialEntries={['/quizzes/15/edit']}>
				<Routes>
					<Route
						path="/quizzes/:id/edit"
						element={<QuizStudioContainer mode="edit" />}
					/>
				</Routes>
			</MemoryRouter>
		</QueryClientProvider>,
	);
}

describe('QuizStudioContainer', () => {
	beforeEach(() => {
		vi.restoreAllMocks();
		vi.spyOn(categoriesApi, 'listAll').mockResolvedValue([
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
				quizCount: 0,
				totalQuizCount: 0,
				requiresQuizReassignment: false,
				isFeatured: false,
				isActive: true,
				createdAt: '2026-12-01T00:00:00Z',
			},
		]);
		vi.spyOn(quizStudioApi, 'getDraft').mockResolvedValue({
			id: 15,
			title: 'Draft Quiz',
			slug: 'draft-quiz',
			description: null,
			createdAt: '2026-12-01T00:00:00Z',
			updatedAt: null,
			publishedAt: null,
			publishedId: null,
			thumbnail: null,
			timeMinutes: 10,
			questionCount: 1,
			difficulty: 'Beginner',
			passingScore: 70,
			isPublic: true,
			status: 'Draft',
			hasUnpublishedChanges: true,
			rating: 0,
			completions: 0,
			categoryId: 1,
			categoryName: 'Science',
			owner: {
				id: 1,
				email: null,
				userName: 'alice',
				displayName: 'Alice',
				avatarUrl: '',
				phoneNumber: null,
				role: 'User',
				createdAt: '2026-12-01T00:00:00Z',
			},
			tags: [],
			questions: [
				{
					id: 1,
					text: 'Q1',
					questionType: 'SingleChoice',
					points: 10,
					timeLimitSeconds: null,
					imageUrl: null,
					explanation: null,
					answers: [
						{ id: 11, text: 'A', isCorrect: true, explanation: '' },
						{ id: 12, text: 'B', isCorrect: false, explanation: '' },
					],
				},
			],
		});
	});

	it('shows stale draft reload banner on 409 conflict during save', async () => {
		const user = userEvent.setup();
		vi.spyOn(quizStudioApi, 'saveDraft').mockRejectedValue(
			new ApiError({
				status: 409,
				title: 'Conflict',
				message: 'Stale draft',
			}),
		);

		renderEditStudio();

		const saveButton = await screen.findByRole('button', {
			name: QUIZ_STUDIO_MESSAGES.saveDraftButton,
		});
		await user.click(saveButton);

		expect(
			await screen.findByText(QUIZ_STUDIO_MESSAGES.staleDraftBanner),
		).toBeInTheDocument();
		expect(
			screen.getByRole('button', { name: QUIZ_STUDIO_MESSAGES.reloadDraftButton }),
		).toBeInTheDocument();
	});
});
