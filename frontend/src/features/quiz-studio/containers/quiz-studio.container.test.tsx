import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createMemoryRouter, RouterProvider } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { curriculumApi } from '@/features/curriculum';
import { ApiError } from '@/shared/api/api-error';
import { quizStudioApi } from '../api/quiz-studio.api';
import { QUIZ_STUDIO_MESSAGES } from '../configurations/messages.const';
import { QuizStudioContainer } from './quiz-studio.container';

vi.mock('@/shared/ui/select', () => import('@/test/mock-select'));

/** The action bar takes fresh props from the studio container, so its renders count the container's. */
const actionBarRenders = vi.hoisted(() => ({ count: 0 }));
vi.mock('../views/studio-action-bar.view', async (importOriginal) => {
	const original = await importOriginal<typeof import('../views/studio-action-bar.view')>();
	return {
		StudioActionBarView: (props: Parameters<typeof original.StudioActionBarView>[0]) => {
			actionBarRenders.count += 1;
			return original.StudioActionBarView(props);
		},
	};
});

function renderEditStudio() {
	const queryClient = new QueryClient({
		defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
	});
	const router = createMemoryRouter(
		[
			{ path: '/quizzes/:id/edit', element: <QuizStudioContainer mode="edit" /> },
			{ path: '*', element: <p>Left studio</p> },
		],
		{ initialEntries: ['/quizzes/15/edit'] },
	);
	return render(
		<QueryClientProvider client={queryClient}>
			<RouterProvider router={router} />
		</QueryClientProvider>,
	);
}

describe('QuizStudioContainer', () => {
	beforeEach(() => {
		vi.restoreAllMocks();
		vi.spyOn(curriculumApi, 'listCurriculums').mockResolvedValue([]);
		vi.spyOn(curriculumApi, 'listGrades').mockResolvedValue([]);
		vi.spyOn(curriculumApi, 'listGradeSubjects').mockResolvedValue([]);
		vi.spyOn(curriculumApi, 'listTopics').mockResolvedValue([]);
		vi.spyOn(curriculumApi, 'getSubjectById').mockRejectedValue(new Error('not needed'));
		vi.spyOn(quizStudioApi, 'getDraft').mockResolvedValue({
			id: 15,
			title: 'Draft Quiz',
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
			educationStage: 'UpperSecondary',
			curriculumId: 1,
			gradeId: 2,
			subjectId: 3,
			subjectName: 'Chemistry',
			subjectSlug: 'chemistry',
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
			questions: [
				{
					id: 1,
					text: 'Q1',
					questionType: 'SingleChoice',
					topicId: null,
					cognitiveLevel: 'Understand',
					contentFormat: 'MarkdownLatex',
					points: 10,
					timeLimitSeconds: null,
					imageUrl: null,
					audioUrl: null,
					explanation: null,
					gradingConfig: null,
					answers: [
						{
							id: 11,
							text: 'A',
							matchText: null,
							orderIndex: null,
							isCorrect: true,
							explanation: '',
						},
						{
							id: 12,
							text: 'B',
							matchText: null,
							orderIndex: null,
							isCorrect: false,
							explanation: '',
						},
					],
				},
			],
		});
	});

	it('keeps preview responses separate from the answer key and clears them on close', async () => {
		const user = userEvent.setup();
		renderEditStudio();
		await screen.findByDisplayValue('Q1');
		const open = screen.getByRole('button', { name: 'Preview' });
		await user.click(open);
		const dialog = await screen.findByRole('dialog');
		const option = within(dialog).getByText('B').closest('button')!;
		await user.click(option);
		expect(option).toHaveAttribute('aria-pressed', 'true');
		await user.click(within(dialog).getByText('Close preview'));
		await waitFor(() => expect(dialog).not.toBeInTheDocument());
		const label = QUIZ_STUDIO_MESSAGES.fields.correctAnswer;
		expect(screen.getByRole('button', { name: label + ' 1' })).toHaveAttribute('aria-pressed', 'true');
		await user.click(open);
		const reopened = await screen.findByRole('dialog');
		expect(within(reopened).getByText('B').closest('button')).toHaveAttribute('aria-pressed', 'false');
	});

	it('does not re-render the studio container for each keystroke', async () => {
		const user = userEvent.setup();
		renderEditStudio();
		const question = await screen.findByDisplayValue('Q1');
		await user.click(question);
		const before = actionBarRenders.count;

		await user.keyboard('abcdefgh');

		expect(question).toHaveValue('Q1abcdefgh');
		// The first keystroke makes the form dirty; the rest change nothing the container reads.
		expect(actionBarRenders.count - before).toBeLessThanOrEqual(2);
	});

	it('adds a focused answer below the current one on Enter', async () => {
		const user = userEvent.setup();
		renderEditStudio();
		await user.click(await screen.findByDisplayValue('A'));
		await user.keyboard('{Enter}');
		await user.keyboard('New answer');
		expect(screen.getByDisplayValue('New answer')).toHaveFocus();
		expect(screen.getByDisplayValue('B')).toBeInTheDocument();
	});

	it('opens quiz settings on demand and returns to the same question', async () => {
		const user = userEvent.setup();
		renderEditStudio();
		const question = await screen.findByDisplayValue('Q1');
		const name = QUIZ_STUDIO_MESSAGES.settings;
		expect(screen.queryByRole('dialog', { name })).not.toBeInTheDocument();
		await user.click(screen.getByRole('button', { name: QUIZ_STUDIO_MESSAGES.actions }));
		await user.click(await screen.findByRole('menuitem', { name }));
		expect(await screen.findByRole('dialog', { name })).toBeInTheDocument();
		await user.keyboard('{Escape}');
		await waitFor(() => expect(screen.queryByRole('dialog', { name })).not.toBeInTheDocument());
		expect(screen.getByDisplayValue('Q1')).toBe(question);
	});

	it('restores a removed question with its answers before autosave', async () => {
		const user = userEvent.setup();
		renderEditStudio();
		await screen.findByDisplayValue('Q1');
		await user.click(screen.getByRole('button', { name: QUIZ_STUDIO_MESSAGES.addQuestionButton }));
		await user.click(screen.getByRole('button', { name: /1\s*Q1/ }));
		await user.click(screen.getByRole('button', { name: QUIZ_STUDIO_MESSAGES.removeQuestionButton }));
		await user.click(screen.getByRole('button', { name: QUIZ_STUDIO_MESSAGES.undo }));
		expect(screen.getByDisplayValue('Q1')).toBeInTheDocument();
		expect(screen.getByDisplayValue('A')).toBeInTheDocument();
	});

	it('moves a question with the keyboard and preserves its text when switching editors', async () => {
		const user = userEvent.setup();
		renderEditStudio();
		await screen.findByDisplayValue('Q1');
		await user.click(
			screen.getByRole('button', { name: QUIZ_STUDIO_MESSAGES.addQuestionButton }),
		);
		const buttons = screen.getAllByRole('button', { name: QUIZ_STUDIO_MESSAGES.moveUp(2) });
		const up = buttons[buttons.length - 1];
		up.focus();
		await user.keyboard('{Enter}');
		await user.click(screen.getByRole('button', { name: /2\s*Q1/ }));
		expect(screen.getByDisplayValue('Q1')).toBeInTheDocument();
	});
	it('keeps newer text when an automatic save finishes after another edit', async () => {
		const user = userEvent.setup();
		let finish!: () => void;
		const delayed = new Promise<void>((resolve) => {
			finish = resolve;
		});
		const save = vi.spyOn(quizStudioApi, 'saveDraft').mockImplementation(async () => {
			await delayed;
			return {
				id: 15,
				draftVersion: 42,
				status: 'Draft' as const,
				publishedId: null,
				hasUnpublishedChanges: true,
				questions: [{ id: 1, answerIds: [11, 12] }],
			};
		});
		renderEditStudio();
		const title = await screen.findByDisplayValue('Draft Quiz');
		await user.type(title, ' A');
		await waitFor(() => expect(save).toHaveBeenCalledTimes(1), { timeout: 3500 });
		await user.type(title, ' B');
		finish();
		await waitFor(() => expect(save).toHaveBeenCalledTimes(2), { timeout: 3500 });
		expect(save).toHaveBeenLastCalledWith(15, expect.objectContaining({
			title: 'Draft Quiz A B',
			expectedDraftVersion: 42,
		}));
		expect(title).toHaveValue('Draft Quiz A B');
		expect(quizStudioApi.getDraft).toHaveBeenCalledTimes(1);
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

		await user.type(await screen.findByDisplayValue('Draft Quiz'), ' changed');
		expect(await screen.findByRole('alert', {}, { timeout: 3500 }))
			.toHaveTextContent(QUIZ_STUDIO_MESSAGES.staleDraftBanner);
		expect(
			screen.getByRole('button', { name: QUIZ_STUDIO_MESSAGES.reloadDraftButton }),
		).toBeInTheDocument();
	});

	it('publishes the version returned by the immediately preceding save', async () => {
		const user = userEvent.setup();
		vi.spyOn(quizStudioApi, 'saveDraft').mockResolvedValue({
			id: 15,
			draftVersion: 42,
			status: 'Draft',
			publishedId: null,
			hasUnpublishedChanges: true,
			questions: [{ id: 1, answerIds: [11, 12] }],
		});
		vi.spyOn(quizStudioApi, 'validatePublish').mockResolvedValue({
			isValid: true,
			draftVersion: 42,
			classroomCount: 0,
			assignmentCount: 0,
			questionsChanged: true,
			detailsChanged: true,
			questionCount: 1,
			hasBrokenReferences: false,
			errors: [],
		});
		const publish = vi.spyOn(quizStudioApi, 'publish').mockResolvedValue({
			trackingId: 1,
			quizId: 15,
			status: 'Succeeded',
			publishedId: 23,
			errorMessage: null,
			createdAt: '2026-12-13T00:00:00Z',
			completedAt: '2026-12-13T00:00:01Z',
		});
		renderEditStudio();
		await user.type(await screen.findByDisplayValue('Draft Quiz'), ' revised');
		await user.click(screen.getByRole('button', { name: QUIZ_STUDIO_MESSAGES.publishButton }));
		const confirm = await screen.findByRole('button', { name: 'Confirm publish' });
		expect(publish).not.toHaveBeenCalled();
		await user.click(confirm);
		await waitFor(() => expect(publish).toHaveBeenCalledWith(15, 42));
	});
	it('shows backend publish-validation errors before publishing', async () => {
		const user = userEvent.setup();
		const publish = vi.spyOn(quizStudioApi, 'publish');
		vi.spyOn(quizStudioApi, 'validatePublish').mockResolvedValue({
			isValid: false,
			draftVersion: 42,
			classroomCount: 0,
			assignmentCount: 0,
			questionsChanged: true,
			detailsChanged: true,
			questionCount: 1,
			hasBrokenReferences: true,
			errors: [
				{
					questionIndex: null,
					questionId: null,
					field: 'subjectId',
					message: 'The quiz subject is inactive.',
					isBroken: true,
				},
			],
		});

		renderEditStudio();

		const publishButton = await screen.findByRole('button', {
			name: QUIZ_STUDIO_MESSAGES.publishButton,
		});
		await user.click(publishButton);

		expect(
			await screen.findByText(QUIZ_STUDIO_MESSAGES.brokenReferencesTitle),
		).toBeInTheDocument();
		expect(screen.getByText(/The quiz subject is inactive\./)).toBeInTheDocument();
		expect(publish).not.toHaveBeenCalled();
	});
});
