import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, useLocation } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { quizSessionsApi } from '@/features/quiz-sessions';
import { quizStudioApi } from '@/features/quiz-studio';
import { quizzesApi } from '@/features/quizzes';
import { libraryApi } from '../api/library.api';
import { LIBRARY_MESSAGES } from '../configurations/messages.const';
import { LibraryContainer } from './library.container';

function tabName(label: string) {
	return (name: string) => name.replace(/ \(\d+\)$/, '') === label;
}

function LocationPreview() {
	const { search } = useLocation();
	return <output aria-label="Query">{search}</output>;
}

function renderLibrary(entry = '/library') {
	const queryClient = new QueryClient({
		defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
	});
	return render(
		<QueryClientProvider client={queryClient}>
			<MemoryRouter initialEntries={[entry]}>
				<LibraryContainer />
				<LocationPreview />
			</MemoryRouter>
		</QueryClientProvider>,
	);
}

describe('LibraryContainer', () => {
	it('keeps one create action in the empty library', async () => {
		vi.mocked(libraryApi.listMyQuizzes).mockResolvedValue({
			items: [],
			totalCount: 0,
			page: 1,
			pageSize: 20,
		});
		renderLibrary('/library?tab=mine');
		await screen.findByText(LIBRARY_MESSAGES.mine.emptyNoneTitle);
		expect(
			screen.getAllByRole('button', { name: LIBRARY_MESSAGES.createQuizButton }),
		).toHaveLength(1);
	});

	beforeEach(() => {
		vi.restoreAllMocks();
		vi.spyOn(libraryApi, 'listMyQuizzes').mockResolvedValue({
			items: [
				{
					id: 7,
					title: 'TypeScript Quiz',
					description: null,
					createdAt: '2026-12-01T00:00:00Z',
					updatedAt: null,
					publishedAt: null,
					publishedId: null,
					thumbnail: null,
					timeMinutes: 5,
					questionCount: 5,
					difficulty: 'Beginner',
					rating: 0,
					completions: 0,
					passingScore: 70,
					isPublic: true,
					status: 'Draft',
					educationStage: 'UpperSecondary',
					curriculumId: null,
					gradeId: null,
					subjectId: 1,
					subjectName: 'Programming',
					subjectSlug: 'programming',
					primaryTopicId: null,
					primaryTopicName: null,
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
				},
			],
			totalCount: 1,
			page: 1,
			pageSize: 20,
		});
		vi.spyOn(libraryApi, 'listSavedQuizzes').mockResolvedValue({
			items: [],
			totalCount: 0,
			page: 1,
			pageSize: 20,
		});
		vi.spyOn(quizzesApi, 'listMyResults').mockResolvedValue({
			items: [],
			totalCount: 0,
			page: 1,
			pageSize: 20,
		});
		vi.spyOn(quizSessionsApi, 'listMine').mockResolvedValue([
			{
				id: 99,
				quizId: 7,
				quizTitle: 'TypeScript Live',
				joinCode: 'ABC123',
				status: 'Completed',
				createdAt: '2026-12-05T10:00:00Z',
				startedAt: '2026-12-05T10:01:00Z',
				endedAt: '2026-12-05T10:15:00Z',
				participantCount: 14,
			},
		]);
	});

	it('does not offer Undo or toggle a quiz already removed in another tab', async () => {
		const user = userEvent.setup();
		vi.mocked(libraryApi.listSavedQuizzes).mockResolvedValueOnce(
			await libraryApi.listMyQuizzes(),
		);
		vi.spyOn(libraryApi, 'getSavedQuizStatus').mockResolvedValue({ isSaved: false });
		const toggle = vi.spyOn(libraryApi, 'toggleSavedQuiz');
		renderLibrary('/library?tab=saved');
		await user.click(
			await screen.findByRole('button', { name: LIBRARY_MESSAGES.saved.unsaveButton }),
		);
		await screen.findByText(LIBRARY_MESSAGES.saved.emptyTitle);
		expect(toggle).not.toHaveBeenCalled();
		expect(
			screen.queryByRole('button', { name: LIBRARY_MESSAGES.toasts.undo }),
		).not.toBeInTheDocument();
	});

	it.each([true, false])(
		'checks current saved state before Undo (already saved: %s)',
		async (alreadySaved) => {
			const user = userEvent.setup();
			const page = await libraryApi.listMyQuizzes();
			vi.mocked(libraryApi.listSavedQuizzes).mockResolvedValueOnce(page);
			const status = vi
				.spyOn(libraryApi, 'getSavedQuizStatus')
				.mockResolvedValueOnce({ isSaved: true })
				.mockResolvedValue({ isSaved: alreadySaved });
			const toggle = vi
				.spyOn(libraryApi, 'toggleSavedQuiz')
				.mockResolvedValueOnce({ isSaved: false })
				.mockResolvedValue({ isSaved: true });
			renderLibrary('/library?tab=saved');
			await user.click(
				await screen.findByRole('button', { name: LIBRARY_MESSAGES.saved.unsaveButton }),
			);
			const undo = await screen.findByRole('button', { name: LIBRARY_MESSAGES.toasts.undo });
			await waitFor(() => expect(undo).toBeEnabled());
			await user.dblClick(undo);
			await waitFor(() => expect(undo).not.toBeInTheDocument());
			expect(status).toHaveBeenCalledTimes(2);
			expect(toggle).toHaveBeenCalledTimes(alreadySaved ? 1 : 2);
		},
	);

	it('opens a linked tab and keeps unrelated query parameters during keyboard navigation', async () => {
		const user = userEvent.setup();
		renderLibrary('/library?tab=sessions&source=home');
		const sessions = await screen.findByRole('tab', {
			name: tabName(LIBRARY_MESSAGES.tabs.sessions),
		});
		expect(sessions).toHaveAttribute('aria-selected', 'true');
		sessions.focus();
		await user.keyboard('{Home}');
		expect(
			screen.getByRole('tab', { name: tabName(LIBRARY_MESSAGES.tabs.saved) }),
		).toHaveAttribute('aria-selected', 'true');
		expect(screen.getByLabelText('Query')).toHaveTextContent('?tab=saved&source=home');
		await user.keyboard('{End}');
		expect(sessions).toHaveFocus();
		expect(sessions).toHaveAttribute('aria-selected', 'true');
	});

	it('renders tabs and switches to Hosted Sessions', async () => {
		const user = userEvent.setup();
		renderLibrary('/library?tab=mine');

		expect(await screen.findByText('TypeScript Quiz')).toBeInTheDocument();

		await user.click(
			screen.getByRole('tab', { name: tabName(LIBRARY_MESSAGES.tabs.sessions) }),
		);
		expect(await screen.findByText('TypeScript Live')).toBeInTheDocument();
		expect(screen.getByText('ABC 123')).toBeInTheDocument();
	});

	it('groups different rooms of one quiz without losing report links', async () => {
		const [session] = await quizSessionsApi.listMine();
		vi.mocked(quizSessionsApi.listMine).mockResolvedValue([
			session,
			{ ...session, id: 124, joinCode: 'def456' },
		]);
		renderLibrary('/library?tab=sessions');
		expect(await screen.findByRole('heading', { name: /TypeScript Live/ })).toBeInTheDocument();
		expect(screen.getAllByRole('link', { name: /TypeScript Live/ })).toHaveLength(2);
		expect(screen.getByText('DEF 456')).toBeInTheDocument();
		expect(screen.getByText('ABC 123')).toBeInTheDocument();
	});
	it('restores search, status, sorting and paging from a shared URL', async () => {
		renderLibrary('/library?search=math&status=Draft&sort=title&pageSize=50&page=2');
		await waitFor(() =>
			expect(libraryApi.listMyQuizzes).toHaveBeenCalledWith({
				search: 'math',
				status: 'Draft',
				sortBy: 'title',
				isDescending: false,
				page: 2,
				pageSize: 50,
			}),
		);
	});

	it('pages the hosted list without requesting it again', async () => {
		const user = userEvent.setup();
		const [session] = await quizSessionsApi.listMine();
		vi.mocked(quizSessionsApi.listMine)
			.mockClear()
			.mockResolvedValue(
				Array.from({ length: 21 }, (_, i) => ({
					...session,
					id: i + 1,
					quizId: i + 1,
					quizTitle: 'Session ' + (i + 1),
				})),
			);
		renderLibrary();
		await user.click(
			screen.getByRole('tab', { name: tabName(LIBRARY_MESSAGES.tabs.sessions) }),
		);
		expect(await screen.findByText('Session 20')).toBeInTheDocument();
		expect(screen.queryByText('Session 21')).not.toBeInTheDocument();
		await user.click(screen.getByRole('button', { name: 'Next page' }));
		expect(await screen.findByText('Session 21')).toBeInTheDocument();
		expect(quizSessionsApi.listMine).toHaveBeenCalledTimes(1);
	});

	it('hides pagination for an empty hosted session list', async () => {
		vi.mocked(quizSessionsApi.listMine).mockResolvedValue([]);
		const user = userEvent.setup();
		renderLibrary();
		await user.click(
			screen.getByRole('tab', { name: tabName(LIBRARY_MESSAGES.tabs.sessions) }),
		);
		expect(await screen.findByText(LIBRARY_MESSAGES.sessions.emptyTitle)).toBeInTheDocument();
		expect(screen.queryByText(/NaN|undefined/)).not.toBeInTheDocument();
		expect(screen.queryByRole('navigation', { name: 'Pagination' })).not.toBeInTheDocument();
	});

	it('keeps failed deletion visible and clears the error when cancelled', async () => {
		const user = userEvent.setup();
		const remove = vi
			.spyOn(quizStudioApi, 'remove')
			.mockRejectedValue(new Error('Cannot delete this quiz'));
		renderLibrary('/library?tab=mine');
		const trigger = await screen.findByRole('button', {
			name: LIBRARY_MESSAGES.mine.rowActionsAriaLabel('TypeScript Quiz'),
		});
		const open = async () => {
			await user.click(trigger);
			await user.click(
				await screen.findByRole('menuitem', { name: LIBRARY_MESSAGES.mine.actions.delete }),
			);
			return screen.findByRole('button', {
				name: LIBRARY_MESSAGES.deleteDialog.confirmButton,
			});
		};
		const confirm = await open();
		expect(remove).not.toHaveBeenCalled();
		await user.click(confirm);
		expect(await screen.findByRole('alert')).toHaveTextContent('Cannot delete this quiz');
		expect(confirm).toBeEnabled();
		await user.keyboard('{Escape}');
		await waitFor(() => expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument());
		await open();
		expect(screen.queryByText('Cannot delete this quiz')).not.toBeInTheDocument();
		expect(remove).toHaveBeenCalledTimes(1);
	});
	it('archives only after explicit confirmation', async () => {
		const user = userEvent.setup();
		const archive = vi.spyOn(quizStudioApi, 'archive').mockResolvedValue(7);
		renderLibrary('/library?tab=mine');
		await user.click(
			await screen.findByRole('button', {
				name: LIBRARY_MESSAGES.mine.rowActionsAriaLabel('TypeScript Quiz'),
			}),
		);
		await user.click(
			await screen.findByRole('menuitem', { name: LIBRARY_MESSAGES.mine.actions.archive }),
		);
		expect(archive).not.toHaveBeenCalled();
		await user.click(
			await screen.findByRole('button', {
				name: LIBRARY_MESSAGES.archiveDialog.confirmButton,
			}),
		);
		await waitFor(() => expect(archive).toHaveBeenCalledWith(7));
	});
	it('awaits delete confirmation before closing dialog', async () => {
		const user = userEvent.setup();
		const removeSpy = vi.spyOn(quizStudioApi, 'remove').mockResolvedValue(undefined);

		renderLibrary('/library?tab=mine');

		const actionsBtn = await screen.findByRole('button', {
			name: LIBRARY_MESSAGES.mine.rowActionsAriaLabel('TypeScript Quiz'),
		});
		await user.click(actionsBtn);
		await user.click(
			screen.getByRole('menuitem', { name: LIBRARY_MESSAGES.mine.actions.delete }),
		);

		await user.click(
			await screen.findByRole('button', {
				name: LIBRARY_MESSAGES.deleteDialog.confirmButton,
			}),
		);

		await waitFor(() => {
			expect(removeSpy).toHaveBeenCalledWith(7);
		});
	});
});
