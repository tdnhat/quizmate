import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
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
			{ path: '/studio/quizzes/:id', element: <QuizStudioContainer mode="edit" /> },
			{ path: '*', element: <p>Left studio</p> },
		],
		{ initialEntries: ['/studio/quizzes/15'] },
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

	it.each(['Matching', 'Ordering'] as const)(
		'explains partial credit before and after enabling it for %s',
		async (type) => {
			const m = QUIZ_STUDIO_MESSAGES;
			const draft = await quizStudioApi.getDraft(15);
			draft.questions[0].questionType = type;
			vi.mocked(quizStudioApi.getDraft).mockResolvedValue(draft);
			renderEditStudio();
			const checkbox = await screen.findByRole('checkbox', {
				name: m.fields.allowPartialCredit,
			});
			const hint = type === 'Matching' ? m.matching.partialHint : m.ordering.partialHint;
			expect(checkbox).not.toBeChecked();
			expect(checkbox).toHaveAccessibleDescription(hint);
			fireEvent.click(checkbox);
			expect(checkbox).toBeChecked();
			expect(checkbox).toHaveAccessibleDescription(hint);
		},
	);

	it('targets the requested overview card for duplicate, delete and undo', async () => {
		const m = QUIZ_STUDIO_MESSAGES;
		const user = userEvent.setup();
		const draft = await quizStudioApi.getDraft(15);
		// Keep this card-targeting test independent of autosave disabling removal mid-click.
		draft.title = '';
		draft.questions.push({ ...draft.questions[0], id: 2, text: 'Second prompt' });
		vi.mocked(quizStudioApi.getDraft).mockResolvedValue(draft);
		renderEditStudio();
		await user.click(await screen.findByRole('radio', { name: m.studioOverview }));
		await user.click(screen.getByRole('button', { name: m.cardActions(2) }));
		await user.click(await screen.findByRole('menuitem', { name: m.duplicateQuestion }));
		expect(screen.getByDisplayValue('Second prompt')).toBeVisible();
		await user.click(screen.getByRole('radio', { name: m.studioOverview }));
		await user.click(screen.getByRole('button', { name: m.cardActions(1) }));
		await user.click(await screen.findByRole('menuitem', { name: m.removeQuestionButton }));
		await user.click(
			within(await screen.findByRole('alertdialog')).getByRole('button', {
				name: m.removeQuestionButton,
			}),
		);
		expect(screen.queryByText('Q1')).toBeNull();
		expect(screen.getAllByText('Second prompt')).toHaveLength(2);
		await user.click(screen.getByRole('button', { name: m.undo }));
		expect(screen.getByDisplayValue('Q1')).toBeVisible();
	});

	it('blocks a long title and refocuses the first invalid field until it is fixed', async () => {
		const m = QUIZ_STUDIO_MESSAGES;
		renderEditStudio();
		const title = await screen.findByDisplayValue('Draft Quiz');
		const prompt = screen.getByDisplayValue('Q1');
		fireEvent.change(prompt, { target: { value: '' } });
		fireEvent.change(title, { target: { value: 'a'.repeat(201) } });
		expect(screen.queryByText(m.ready)).toBeNull();
		expect(title).not.toHaveAccessibleDescription(m.validation.titleLength);
		fireEvent.click(screen.getByRole('button', { name: m.publishButton }));
		expect(title).toHaveAccessibleDescription(m.validation.titleLength);
		await waitFor(() => expect(title).toHaveFocus());
		fireEvent.change(title, { target: { value: 'a'.repeat(200) } });
		expect(screen.queryByText(m.ready)).toBeNull();
		fireEvent.click(screen.getByRole('button', { name: m.publishButton }));
		await waitFor(() => expect(prompt).toHaveFocus());
		expect(prompt).toHaveAttribute('aria-invalid', 'true');
		expect(prompt).toHaveAccessibleDescription(/question must have text/i);
		fireEvent.change(prompt, { target: { value: 'Q1' } });
		expect(screen.getByRole('button', { name: m.checkBeforePublish })).toBeVisible();
	});

	it('cancels a deletion and undoes two confirmed removals in reverse order', async () => {
		const m = QUIZ_STUDIO_MESSAGES;
		const user = userEvent.setup();
		const draft = await quizStudioApi.getDraft(15);
		draft.questions.push(
			...[2, 3].map((id) => ({ ...draft.questions[0], id, text: 'Q' + id })),
		);
		vi.mocked(quizStudioApi.getDraft).mockResolvedValue(draft);
		renderEditStudio();
		await screen.findByDisplayValue('Q1');
		const remove = () =>
			user.click(screen.getByRole('button', { name: m.removeQuestionButton }));
		await remove();
		await user.keyboard('{Escape}');
		expect(screen.getByDisplayValue('Q1')).toBeVisible();
		for (const n of [1, 2]) {
			await remove();
			const dialog = await screen.findByRole('alertdialog');
			await user.click(within(dialog).getByRole('button', { name: m.removeQuestionButton }));
			expect(screen.getByDisplayValue('Q' + (n + 1))).toBeVisible();
		}
		for (const n of [2, 1]) {
			await user.click(screen.getByRole('button', { name: m.undo }));
			expect(screen.getByDisplayValue('Q' + n)).toBeVisible();
		}
		expect(screen.queryByRole('button', { name: m.undo })).toBeNull();
	});

	it('shows unsaved edits in overview and opens the selected question', async () => {
		const m = QUIZ_STUDIO_MESSAGES;
		renderEditStudio();
		fireEvent.change(await screen.findByDisplayValue('Q1'), {
			target: { value: 'Updated prompt' },
		});
		const modes = within(screen.getByRole('radiogroup', { name: m.studioMode }));
		fireEvent.click(modes.getByRole('radio', { name: m.studioOverview }));
		expect(modes.getByRole('radio', { name: m.studioOverview })).toBeChecked();
		fireEvent.click(screen.getByRole('button', { name: /Updated prompt/ }));
		expect(screen.getByDisplayValue('Updated prompt')).toBeInTheDocument();
		expect(screen.getByRole('radio', { name: m.studioEditor })).toBeChecked();
	});

	it('keeps the type picker visible and retains collapsed settings when navigating questions', async () => {
		const user = userEvent.setup();
		const m = QUIZ_STUDIO_MESSAGES;
		renderEditStudio();
		await screen.findByDisplayValue('Q1');
		const outline = within(screen.getByRole('navigation', { name: m.questionsSectionTitle }));
		const toggle = () => screen.getByRole('button', { name: m.questionSettings });
		expect(toggle()).toHaveAttribute('aria-expanded', 'false');
		expect(screen.getByRole('combobox', { name: m.fields.questionType })).toBeVisible();
		expect(screen.queryByRole('spinbutton', { name: m.fields.points })).toBeNull();
		await user.click(toggle());
		const time = screen.getByRole('spinbutton', { name: m.fields.timeLimitSeconds });
		await user.type(time, '35');
		await user.type(
			screen.getByRole('textbox', { name: m.fields.audioUrl }),
			'https://example.org/a.mp3',
		);
		await user.click(toggle());
		expect(toggle()).toHaveAttribute('aria-expanded', 'false');
		await user.click(outline.getByRole('button', { name: m.addQuestionButton }));
		expect(outline.getByRole('button', { current: 'step' })).toHaveTextContent('2');
		await user.click(outline.getByRole('button', { name: /1.*Q1/ }));
		expect(toggle()).toHaveAttribute('aria-expanded', 'false');
		await user.click(toggle());
		expect(screen.getByRole('spinbutton', { name: m.fields.timeLimitSeconds })).toHaveValue(35);
		expect(screen.getByRole('textbox', { name: m.fields.audioUrl })).toHaveValue(
			'https://example.org/a.mp3',
		);
	});

	it('opens advanced options and focuses a time error on a different question', async () => {
		const user = userEvent.setup();
		const m = QUIZ_STUDIO_MESSAGES;
		const draft = await quizStudioApi.getDraft(15);
		draft.questions.push({ ...draft.questions[0], id: 2, text: 'Q2', timeLimitSeconds: 3 });
		vi.mocked(quizStudioApi.getDraft).mockResolvedValue(draft);
		renderEditStudio();
		await screen.findByDisplayValue('Q1');
		await user.click(screen.getByRole('button', { name: m.publishButton }));
		expect(await screen.findByDisplayValue('Q2')).toBeVisible();
		expect(screen.getByRole('button', { name: m.questionSettings })).toHaveAttribute(
			'aria-expanded',
			'true',
		);
		const time = screen.getByRole('spinbutton', { name: m.fields.timeLimitSeconds });
		await waitFor(() => expect(time).toHaveFocus());
		await user.clear(time);
		await user.type(time, '20');
		expect(time).toBeVisible();
		expect(time).toHaveValue(20);
	});

	it('refocuses a missing answer on repeated publish attempts without saving', async () => {
		const user = userEvent.setup();
		const draft = await quizStudioApi.getDraft(15);
		draft.questions[0].answers[0].isCorrect = false;
		vi.mocked(quizStudioApi.getDraft).mockResolvedValue(draft);
		const save = vi.spyOn(quizStudioApi, 'saveDraft');
		renderEditStudio();
		const correct = await screen.findByRole('radio', { name: 'Correct option A' });
		for (let attempt = 0; attempt < 2; attempt++) {
			await user.click(
				screen.getByRole('button', { name: QUIZ_STUDIO_MESSAGES.publishButton }),
			);
			await waitFor(() => expect(correct).toHaveFocus());
			expect(correct.closest('fieldset')).toHaveAccessibleDescription(
				/exactly one correct answer/,
			);
		}
		expect(save).not.toHaveBeenCalled();
		await user.keyboard(' ');
		expect(correct.closest('fieldset')).not.toHaveAttribute('aria-describedby');
		expect(correct).toBeChecked();
		expect(correct).not.toHaveAttribute('aria-invalid');
	});

	it('links a duplicate error to the two affected choice fields until corrected', async () => {
		const user = userEvent.setup();
		renderEditStudio();
		const first = await screen.findByDisplayValue('A');
		const second = screen.getByDisplayValue('B');
		await user.clear(second);
		expect(second).not.toHaveAttribute('aria-invalid');
		await user.click(screen.getByRole('button', { name: QUIZ_STUDIO_MESSAGES.publishButton }));
		expect(second).toHaveAccessibleDescription('An answer must have text.');
		expect(first).not.toHaveAttribute('aria-invalid');
		await user.type(second, 'a');
		for (const field of [first, second]) {
			expect(field).toHaveAttribute('aria-invalid', 'true');
			expect(field).toHaveAccessibleDescription(/Two answers say/);
		}
		await user.type(second, 'b');
		expect(first).not.toHaveAttribute('aria-invalid');
		expect(second).not.toHaveAttribute('aria-describedby');
	});

	it('uses a single radio group and keeps the key attached to the moved answer', async () => {
		const user = userEvent.setup();
		const m = QUIZ_STUDIO_MESSAGES;
		const save = vi.spyOn(quizStudioApi, 'saveDraft').mockResolvedValue({
			id: 15,
			draftVersion: 42,
			status: 'Draft',
			publishedId: null,
			hasUnpublishedChanges: true,
			questions: [{ id: 1, answerIds: [12, 11] }],
		});
		renderEditStudio();
		const first = await screen.findByRole('radio', { name: m.choice.correct('A') });
		const second = screen.getByRole('radio', { name: m.choice.correct('B') });
		expect(first).toBeChecked();
		expect(screen.queryByRole('checkbox', { name: m.fields.allowPartialCredit })).toBeNull();
		first.focus();
		await user.keyboard('{ArrowDown}');
		expect(second).toHaveFocus();
		expect(second).toBeChecked();
		expect(first).not.toBeChecked();
		await user.click(second);
		expect(second).toBeChecked();
		await user.click(screen.getByRole('button', { name: m.choice.actions('B') }));
		await user.click(await screen.findByRole('button', { name: m.fields.moveUp }));
		const moved = screen.getByRole('textbox', { name: m.choice.text('A') });
		await waitFor(() => expect(moved).toHaveFocus());
		expect(moved).toHaveValue('B');
		expect(screen.getByRole('radio', { name: m.choice.correct('A') })).toBeChecked();
		await waitFor(() => expect(save).toHaveBeenCalled(), { timeout: 3500 });
		expect(save.mock.calls[0][1].questions[0].answers).toMatchObject([
			{ id: 12, text: 'B', isCorrect: true },
			{ id: 11, text: 'A', isCorrect: false },
		]);
	});

	it('allows independent multiple choices and saves one selected option with partial credit', async () => {
		const user = userEvent.setup();
		const m = QUIZ_STUDIO_MESSAGES;
		const save = vi.spyOn(quizStudioApi, 'saveDraft').mockResolvedValue({
			id: 15,
			draftVersion: 42,
			status: 'Draft',
			publishedId: null,
			hasUnpublishedChanges: true,
			questions: [{ id: 1, answerIds: [11, 12] }],
		});
		renderEditStudio();
		{
			const item = await screen.findByRole('option', {
				name: m.questionTypeLabels.MultipleChoice,
			});
			await user.click(item);
		}
		const first = screen.getByRole('checkbox', { name: m.choice.correct('A') });
		const second = screen.getByRole('checkbox', { name: m.choice.correct('B') });
		second.focus();
		await user.keyboard(' ');
		expect(first).toBeChecked();
		expect(second).toBeChecked();
		await user.click(first);
		expect(first).not.toBeChecked();
		expect(second).toBeChecked();
		expect(
			screen.getByRole('checkbox', { name: m.fields.allowPartialCredit }),
		).toHaveAccessibleDescription(m.choice.partialHint);
		await user.click(screen.getByRole('checkbox', { name: m.fields.allowPartialCredit }));
		expect(screen.getByText(m.choice.partialHint)).toBeVisible();
		await waitFor(() => expect(save).toHaveBeenCalled(), { timeout: 3500 });
		const question = save.mock.calls[0][1].questions[0];
		expect(question.questionType).toBe('MultipleChoice');
		expect(question.answers.map((a) => a.isCorrect)).toEqual([false, true]);
		expect(JSON.parse(question.gradingConfig!)).toMatchObject({ allowPartialCredit: true });
	});

	it('deletes the correct option without selecting another and keeps the two-row minimum', async () => {
		const user = userEvent.setup();
		const m = QUIZ_STUDIO_MESSAGES;
		const draft = await quizStudioApi.getDraft(15);
		draft.questions[0].answers[0].explanation = 'Keep this note';
		vi.mocked(quizStudioApi.getDraft).mockResolvedValue(draft);
		// The confirmation dialog can stay open past the autosave delay.
		vi.spyOn(quizStudioApi, 'saveDraft').mockImplementation(async (_, request) => ({
			id: 15,
			draftVersion: 42,
			status: 'Draft',
			publishedId: null,
			hasUnpublishedChanges: true,
			questions: [{ id: 1, answerIds: request.questions[0].answers.map((a) => a.id ?? 13) }],
		}));
		renderEditStudio();
		await user.click(await screen.findByRole('button', { name: m.choice.add }));
		await waitFor(() =>
			expect(screen.getByRole('textbox', { name: m.choice.text('C') })).toHaveFocus(),
		);
		await user.type(screen.getByRole('textbox', { name: m.choice.text('C') }), 'C');
		await user.click(screen.getByRole('button', { name: m.choice.actions('A') }));
		await user.click(await screen.findByRole('button', { name: m.choice.remove('A') }));
		expect(await screen.findByRole('alertdialog')).toHaveTextContent(m.choice.removeNote);
		await user.keyboard('{Escape}');
		await waitFor(() => expect(screen.queryByRole('alertdialog')).toBeNull());
		expect(screen.getByRole('radio', { name: m.choice.correct('A') })).toBeChecked();
		await user.click(screen.getByRole('button', { name: m.choice.actions('A') }));
		await user.click(await screen.findByRole('button', { name: m.choice.remove('A') }));
		const dialog = await screen.findByRole('alertdialog');
		await user.click(within(dialog).getByRole('button', { name: m.choice.remove('A') }));
		await waitFor(() => expect(screen.getByDisplayValue('B')).toHaveFocus());
		const options = within(screen.getByRole('group', { name: m.answerHints.SingleChoice }));
		expect(options.getAllByRole('radio')).toHaveLength(2);
		expect(options.queryByRole('radio', { checked: true })).toBeNull();
		expect(screen.queryByText(/exactly one correct answer/)).toBeNull();
		// Autosave wraps the disabled button in a tooltip and remounts it when ready.
		const publish = await waitFor(() => {
			const button = screen.getByRole('button', { name: m.publishButton });
			expect(button).toBeEnabled();
			return button;
		});
		await user.click(publish);
		expect(await screen.findByText(/exactly one correct answer/)).toBeVisible();
		await user.click(screen.getByRole('button', { name: m.choice.actions('A') }));
		await screen.findByRole('button', { name: m.fields.moveDown });
		expect(screen.queryByRole('button', { name: m.choice.remove('A') })).toBeNull();
	});

	it('keeps the stored order, IDs and explanations of reversed True/False options', async () => {
		const user = userEvent.setup();
		const m = QUIZ_STUDIO_MESSAGES;
		const draft = await quizStudioApi.getDraft(15);
		const q = draft.questions[0];
		q.questionType = 'TrueFalse';
		q.answers[0].text = 'False';
		q.answers[1].text = 'True';
		q.answers[1].explanation = 'Keep me';
		vi.mocked(quizStudioApi.getDraft).mockResolvedValue(draft);
		const save = vi.spyOn(quizStudioApi, 'saveDraft').mockResolvedValue({
			id: 15,
			draftVersion: 42,
			status: 'Draft',
			publishedId: null,
			hasUnpublishedChanges: true,
			questions: [{ id: 1, answerIds: [11, 12] }],
		});
		renderEditStudio();
		const no = await screen.findByRole('radio', { name: m.choice.falseLabel });
		expect(no).toBeChecked();
		expect(screen.queryByRole('button', { name: m.choice.add })).toBeNull();
		expect(screen.queryByRole('button', { name: m.choice.actions('A') })).toBeNull();
		expect(screen.queryByRole('checkbox', { name: m.fields.allowPartialCredit })).toBeNull();
		await user.click(screen.getByText(m.choice.trueLabel));
		expect(no).not.toBeChecked();
		expect(screen.getByRole('radio', { name: m.choice.trueLabel })).toBeChecked();
		await waitFor(() => expect(save).toHaveBeenCalled(), { timeout: 3500 });
		expect(save.mock.calls[0][1].questions[0].answers).toMatchObject([
			{ id: 11, text: 'False', isCorrect: false },
			{ id: 12, text: 'True', isCorrect: true, explanation: 'Keep me' },
		]);
	});

	it('requires confirmation before replacing nonstandard True/False labels', async () => {
		const user = userEvent.setup();
		const m = QUIZ_STUDIO_MESSAGES;
		const draft = await quizStudioApi.getDraft(15);
		draft.questions[0].questionType = 'TrueFalse';
		vi.mocked(quizStudioApi.getDraft).mockResolvedValue(draft);
		renderEditStudio();
		const reset = await screen.findByRole('button', { name: m.choice.reset });
		await user.click(reset);
		await screen.findByRole('alertdialog');
		await user.keyboard('{Escape}');
		await waitFor(() => expect(screen.queryByRole('alertdialog')).toBeNull());
		expect(screen.getByRole('radio', { name: 'A' })).toBeChecked();
		await user.click(reset);
		const dialog = await screen.findByRole('alertdialog');
		await user.click(within(dialog).getByRole('button', { name: m.choice.reset }));
		expect(screen.getByRole('radio', { name: m.choice.trueLabel })).not.toBeChecked();
		expect(screen.getByRole('radio', { name: m.choice.falseLabel })).not.toBeChecked();
	});

	it('keeps answers on Escape and replaces them only after confirmation', async () => {
		const user = userEvent.setup();
		const save = vi.spyOn(quizStudioApi, 'saveDraft').mockResolvedValue({
			id: 15,
			draftVersion: 42,
			status: 'Draft',
			publishedId: null,
			hasUnpublishedChanges: true,
			questions: [{ id: 1, answerIds: [31, 32] }],
		});
		renderEditStudio();
		const m = QUIZ_STUDIO_MESSAGES;
		const option = await screen.findByRole('option', { name: m.questionTypeLabels.TrueFalse });
		await user.click(option);
		expect(await screen.findByRole('alertdialog')).toBeInTheDocument();
		await user.keyboard('{Escape}');
		await waitFor(() => expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument());
		expect(screen.getByDisplayValue('A')).toBeInTheDocument();
		expect(screen.getByDisplayValue('B')).toBeInTheDocument();
		expect(save).not.toHaveBeenCalled();
		await user.click(option);
		await user.click(await screen.findByRole('button', { name: m.typeChange.confirm }));
		expect(await screen.findByRole('radio', { name: m.choice.trueLabel })).not.toBeChecked();
		await waitFor(
			() =>
				expect(save).toHaveBeenCalledWith(
					15,
					expect.objectContaining({
						questions: [
							expect.objectContaining({
								id: 1,
								text: 'Q1',
								questionType: 'TrueFalse',
								answers: ['True', 'False'].map((text) =>
									expect.objectContaining({
										id: null,
										text,
										isCorrect: false,
									}),
								),
							}),
						],
					}),
				),
			{ timeout: 3500 },
		);
	});

	it('keeps an explained ordering item on cancel and focuses its neighbour after confirmed removal', async () => {
		const m = QUIZ_STUDIO_MESSAGES;
		const user = userEvent.setup();
		const draft = await quizStudioApi.getDraft(15);
		const q = draft.questions[0];
		q.questionType = 'Ordering';
		q.answers[0].orderIndex = 0;
		q.answers[0].explanation = 'Note A';
		q.answers[1].orderIndex = 1;
		vi.mocked(quizStudioApi.getDraft).mockResolvedValue(draft);
		renderEditStudio();
		await user.click(await screen.findByRole('button', { name: m.addAnswerByType.Ordering }));
		const remove = async () => {
			await user.click(screen.getByRole('button', { name: m.ordering.actions(1) }));
			await user.click(await screen.findByRole('menuitem', { name: m.ordering.remove(1) }));
		};
		await remove();
		expect(await screen.findByRole('alertdialog')).toHaveTextContent(m.ordering.removeNote);
		await user.keyboard('{Escape}');
		await waitFor(() => expect(screen.queryByRole('alertdialog')).toBeNull());
		expect(screen.getByDisplayValue('A')).toBeInTheDocument();
		await remove();
		const dialog = await screen.findByRole('alertdialog');
		await user.click(within(dialog).getByRole('button', { name: m.ordering.remove(1) }));
		await waitFor(() => expect(screen.getByDisplayValue('B')).toHaveFocus());
		expect(screen.getByRole('textbox', { name: m.fields.orderItem(1) })).toHaveValue('B');
		await user.click(screen.getByRole('button', { name: m.ordering.actions(1) }));
		await screen.findByRole('menuitem', { name: m.ordering.down(1) });
		expect(screen.queryByRole('menuitem', { name: m.ordering.remove(1) })).toBeNull();
		await user.keyboard('{Escape}');
	});

	it('moves whole ordering rows, saves zero-based positions and reopens by orderIndex', async () => {
		const m = QUIZ_STUDIO_MESSAGES;
		const user = userEvent.setup();
		const draft = await quizStudioApi.getDraft(15);
		const q = draft.questions[0];
		q.questionType = 'Ordering';
		q.gradingConfig = JSON.stringify({ AllowPartialCredit: true, custom: 7 });
		q.answers[0].orderIndex = 0;
		q.answers[0].explanation = 'Note A';
		q.answers[1].orderIndex = 1;
		vi.mocked(quizStudioApi.getDraft).mockResolvedValue(draft);
		const save = vi.spyOn(quizStudioApi, 'saveDraft').mockResolvedValue({
			id: 15,
			draftVersion: 42,
			status: 'Draft',
			publishedId: null,
			hasUnpublishedChanges: true,
			questions: [{ id: 1, answerIds: [12, 11] }],
		});
		const studio = renderEditStudio();
		const item = (n: number) => screen.getByRole('textbox', { name: m.fields.orderItem(n) });
		await user.click(await screen.findByRole('button', { name: m.ordering.actions(1) }));
		const down = await screen.findByRole('menuitem', { name: m.ordering.down(1) });
		expect(screen.getByRole('menuitem', { name: /Move item 1 up/i })).toHaveAttribute(
			'aria-disabled',
			'true',
		);
		expect(screen.queryByRole('menuitem', { name: m.ordering.remove(1) })).toBeNull();
		await user.click(down);
		await waitFor(() => expect(item(2)).toHaveFocus());
		expect(item(2)).toHaveValue('A');
		expect(screen.getByText(m.ordering.moved(1, 2))).toBeInTheDocument();
		await waitFor(() => expect(save).toHaveBeenCalled(), { timeout: 3500 });
		const sent = save.mock.calls[0][1].questions[0];
		expect(sent.answers).toMatchObject([
			{ id: 12, text: 'B', orderIndex: 0, isCorrect: false },
			{ id: 11, text: 'A', orderIndex: 1, isCorrect: true, explanation: 'Note A' },
		]);
		expect(JSON.parse(sent.gradingConfig!)).toEqual(JSON.parse(q.gradingConfig));
		studio.unmount();
		for (const answer of q.answers) {
			answer.orderIndex =
				sent.answers.find((row) => row.id === answer.id)?.orderIndex ?? null;
		}
		renderEditStudio();
		await screen.findByRole('list', { name: m.ordering.title });
		expect(item(1)).toHaveValue('B');
		expect(item(2)).toHaveValue('A');
		await user.click(screen.getByRole('button', { name: m.previewButton }));
		const dialog = await screen.findByRole('dialog');
		const first = within(dialog).getAllByRole('listitem')[0];
		await user.click(within(first).getByRole('button', { name: /^Move .+ down$/i }));
		expect(within(dialog).getAllByRole('listitem')[1]).toBe(first);
		await user.keyboard('{Escape}');
		await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
		expect(item(1)).toHaveValue('B');
		expect(item(2)).toHaveValue('A');
		expect(save).toHaveBeenCalledTimes(1);
	});

	it('edits a match directly and reopens the saved draft without changing other pairs', async () => {
		const m = QUIZ_STUDIO_MESSAGES.matching;
		const draft = await quizStudioApi.getDraft(15);
		const q = draft.questions[0];
		q.questionType = 'Matching';
		q.gradingConfig = JSON.stringify({
			AllowPartialCredit: true,
			CaseSensitive: true,
			custom: 7,
		});
		q.answers[0].matchText = 'Alpha';
		q.answers[0].explanation = 'Note A';
		q.answers[1].matchText = 'Beta';
		vi.mocked(quizStudioApi.getDraft).mockResolvedValue(draft);
		const save = vi.spyOn(quizStudioApi, 'saveDraft').mockResolvedValue({
			id: 15,
			draftVersion: 42,
			status: 'Draft',
			publishedId: null,
			hasUnpublishedChanges: true,
			questions: [{ id: 1, answerIds: [11, 12] }],
		});
		const studio = renderEditStudio();
		const right = await screen.findByRole('textbox', { name: m.right(1) });
		expect(screen.getByText(m.left(1))).toBeVisible();
		expect(screen.getByText(m.right(1))).toBeVisible();
		expect(save).not.toHaveBeenCalled();
		fireEvent.change(right, { target: { value: 'Gamma' } });
		await waitFor(() => expect(save).toHaveBeenCalled(), { timeout: 3500 });
		const sent = save.mock.calls[0][1].questions[0];
		expect(sent.answers).toMatchObject([
			{ id: 11, text: 'A', matchText: 'Gamma', explanation: 'Note A', isCorrect: true },
			{ id: 12, text: 'B', matchText: 'Beta', isCorrect: false },
		]);
		expect(JSON.parse(sent.gradingConfig!)).toEqual(JSON.parse(q.gradingConfig));
		studio.unmount();
		q.answers.forEach((answer, i) => {
			answer.matchText = sent.answers[i].matchText ?? null;
		});
		renderEditStudio();
		expect(await screen.findByRole('textbox', { name: m.right(1) })).toHaveValue('Gamma');
		expect(screen.getByRole('textbox', { name: m.right(2) })).toHaveValue('Beta');
	});

	it('swaps only the matching targets when connecting two rows', async () => {
		const m = QUIZ_STUDIO_MESSAGES;
		const user = userEvent.setup();
		const draft = await quizStudioApi.getDraft(15);
		const q = draft.questions[0];
		q.questionType = 'Matching';
		q.answers[0].matchText = 'Alpha';
		q.answers[1].matchText = 'Beta';
		vi.mocked(quizStudioApi.getDraft).mockResolvedValue(draft);
		renderEditStudio();
		await user.click(await screen.findByRole('button', { name: m.linkFrom(1) }));
		await user.keyboard('{Escape}');
		await user.click(screen.getByRole('button', { name: m.linkTo(2) }));
		expect(screen.getByRole('textbox', { name: m.matching.right(1) })).toHaveValue('Alpha');
		await user.click(screen.getByRole('button', { name: m.linkFrom(1) }));
		expect(screen.getByRole('textbox', { name: m.matching.left(1) })).toHaveValue('A');
		expect(screen.getByRole('textbox', { name: m.matching.right(1) })).toHaveValue('Beta');
		expect(screen.getByRole('textbox', { name: m.matching.right(2) })).toHaveValue('Alpha');
	});

	it('keeps both sides together when moving a pair', async () => {
		const m = QUIZ_STUDIO_MESSAGES.matching;
		const user = userEvent.setup();
		const draft = await quizStudioApi.getDraft(15);
		const q = draft.questions[0];
		q.questionType = 'Matching';
		q.answers[0].matchText = 'Alpha';
		q.answers[1].matchText = 'Beta';
		vi.mocked(quizStudioApi.getDraft).mockResolvedValue(draft);
		renderEditStudio();
		await user.click(await screen.findByRole('button', { name: m.actions(1) }));
		await user.click(
			await screen.findByRole('menuitem', { name: QUIZ_STUDIO_MESSAGES.fields.moveDown }),
		);
		expect(screen.getByRole('textbox', { name: m.left(1) })).toHaveValue('B');
		expect(screen.getByRole('textbox', { name: m.right(1) })).toHaveValue('Beta');
		expect(screen.getByRole('textbox', { name: m.left(2) })).toHaveValue('A');
		expect(screen.getByRole('textbox', { name: m.right(2) })).toHaveValue('Alpha');
	});

	it('duplicates from the question header and moves the copy using its menu', async () => {
		const m = QUIZ_STUDIO_MESSAGES;
		const user = userEvent.setup();
		renderEditStudio();
		await user.click(await screen.findByRole('button', { name: m.duplicateQuestion }));
		fireEvent.change(screen.getByDisplayValue('Q1'), { target: { value: 'Copy' } });
		await user.click(screen.getByRole('button', { name: m.questionActions }));
		await user.click(await screen.findByRole('menuitem', { name: m.fields.moveUp }));
		expect(screen.getByRole('button', { current: 'step' })).toHaveTextContent(/1.*Copy/);
		await user.click(screen.getByRole('button', { name: /2.*Q1/ }));
		expect(screen.getByDisplayValue('Q1')).toBeVisible();
	});

	it('moves selected text into a variant only on confirmation and keeps the preview private', async () => {
		const m = QUIZ_STUDIO_MESSAGES;
		const user = userEvent.setup();
		const draft = await quizStudioApi.getDraft(15);
		const q = draft.questions[0];
		q.questionType = 'FillInTheBlank';
		q.contentFormat = 'PlainText';
		q.text = 'Thủ đô là Hà Nội.';
		q.answers = [];
		vi.mocked(quizStudioApi.getDraft).mockResolvedValue(draft);
		const save = vi.spyOn(quizStudioApi, 'saveDraft').mockResolvedValue({
			id: 15,
			draftVersion: 42,
			status: 'Draft',
			publishedId: null,
			hasUnpublishedChanges: true,
			questions: [{ id: 1, answerIds: [51] }],
		});
		renderEditStudio();
		const prompt = await screen.findByDisplayValue<HTMLTextAreaElement>(q.text);
		const select = async () => {
			prompt.focus();
			prompt.setSelectionRange(q.text.indexOf('Hà'), q.text.length - 1);
			await user.click(screen.getByRole('button', { name: m.blank.create }));
			return screen.findByRole('alertdialog');
		};
		await select();
		await user.keyboard('{Escape}');
		await waitFor(() => expect(screen.queryByRole('alertdialog')).toBeNull());
		expect(prompt).toHaveValue(q.text);
		expect(screen.getByRole('textbox', { name: m.blank.variant(1) })).toHaveValue('');
		expect(save).not.toHaveBeenCalled();
		const confirmation = await select();
		await user.click(within(confirmation).getByRole('button', { name: m.blank.create }));
		expect(prompt).toHaveValue('Thủ đô là ⟦①⟧.');
		const variant = screen.getByRole('textbox', { name: m.blank.variant(1) });
		expect(variant).toHaveValue('Hà Nội');
		await user.click(screen.getByRole('checkbox', { name: m.fields.caseSensitive }));
		await waitFor(() => expect(save).toHaveBeenCalled(), { timeout: 3500 });
		const sent = save.mock.calls[0][1].questions[0];
		expect(sent).toMatchObject({
			text: 'Thủ đô là ⟦①⟧.',
			answers: [{ text: 'Hà Nội', isCorrect: true }],
		});
		expect(JSON.parse(sent.gradingConfig!)).toMatchObject({ caseSensitive: true });
		await user.click(screen.getByRole('button', { name: m.previewButton }));
		const preview = await screen.findByRole('dialog');
		expect(preview).toHaveTextContent('Thủ đô là ⟦①⟧.');
		expect(preview).not.toHaveTextContent('Hà Nội');
		await user.type(within(preview).getByRole('textbox'), 'Another answer');
		await user.click(within(preview).getByText(m.preview.close));
		expect(variant).toHaveValue('Hà Nội');
		expect(prompt).toHaveValue('Thủ đô là ⟦①⟧.');
		expect(save).toHaveBeenCalledTimes(1);
	});

	it('inserts at the cursor, honours IME composition and confirms removal of an explained variant', async () => {
		const m = QUIZ_STUDIO_MESSAGES;
		const user = userEvent.setup();
		const draft = await quizStudioApi.getDraft(15);
		const q = draft.questions[0];
		q.questionType = 'FillInTheBlank';
		q.answers[1].explanation = 'Saved note';
		vi.mocked(quizStudioApi.getDraft).mockResolvedValue(draft);
		renderEditStudio();
		const prompt = await screen.findByDisplayValue<HTMLTextAreaElement>('Q1');
		prompt.focus();
		prompt.setSelectionRange(1, 1);
		await user.click(screen.getByRole('button', { name: m.blank.create }));
		expect(prompt).toHaveValue('Q⟦①⟧1');
		expect(screen.getByText(m.blank.inactive)).toBeVisible();
		const first = screen.getByRole('textbox', { name: m.blank.variant(1) });
		fireEvent.keyDown(first, { key: 'Enter', isComposing: true });
		expect(screen.queryByRole('textbox', { name: m.blank.variant(3) })).toBeNull();
		await user.click(screen.getByRole('button', { name: m.blank.actions(2) }));
		await user.click(await screen.findByRole('menuitem', { name: m.blank.remove(2) }));
		const confirmation = await screen.findByRole('alertdialog');
		expect(confirmation).toHaveTextContent(m.blank.removeNote);
		await user.click(within(confirmation).getByRole('button', { name: m.blank.remove(2) }));
		expect(screen.queryByRole('textbox', { name: m.blank.variant(2) })).toBeNull();
		expect(first).toHaveValue('A');
	});

	it('does not silently accept a previously inactive variant after filtering and refilling it', async () => {
		const user = userEvent.setup();
		const draft = await quizStudioApi.getDraft(15);
		draft.questions[0].questionType = 'FillInTheBlank';
		vi.mocked(quizStudioApi.getDraft).mockResolvedValue(draft);
		const save = vi
			.spyOn(quizStudioApi, 'saveDraft')
			.mockImplementation(async (_, request) => ({
				id: 15,
				draftVersion: 42,
				status: 'Draft',
				publishedId: null,
				hasUnpublishedChanges: true,
				questions: [
					{ id: 1, answerIds: request.questions[0].answers.map((a) => a.id ?? 13) },
				],
			}));
		renderEditStudio();
		await user.clear(await screen.findByDisplayValue('B'));
		await waitFor(() => expect(save).toHaveBeenCalledTimes(1), { timeout: 3500 });
		expect(save.mock.calls[0][1].questions[0].answers).toHaveLength(1);
		await user.type(
			screen.getByRole('textbox', { name: QUIZ_STUDIO_MESSAGES.blank.variant(2) }),
			'other',
		);
		await waitFor(() => expect(save).toHaveBeenCalledTimes(2), { timeout: 3500 });
		expect(save.mock.calls[1][1].questions[0].answers).toMatchObject([
			{ id: 11, text: 'A', isCorrect: true },
			{ id: null, text: 'other', isCorrect: false },
		]);
		expect(screen.getByText(QUIZ_STUDIO_MESSAGES.blank.inactive)).toBeVisible();
	});

	it('merges an assigned ID into a moved and edited row while another row is added during autosave', async () => {
		const user = userEvent.setup();
		const m = QUIZ_STUDIO_MESSAGES;
		let finish!: () => void;
		const delay = new Promise<void>((resolve) => {
			finish = resolve;
		});
		const save = vi.spyOn(quizStudioApi, 'saveDraft').mockImplementation(async (_, request) => {
			await delay;
			return {
				id: 15,
				draftVersion: 42,
				status: 'Draft',
				publishedId: null,
				hasUnpublishedChanges: true,
				questions: [
					{
						id: 1,
						answerIds: request.questions[0].answers.map((a, i) => a.id ?? 20 + i),
					},
				],
			};
		});
		renderEditStudio();
		const add = await screen.findByRole('button', { name: m.choice.add });
		await user.click(add);
		await user.type(screen.getByRole('textbox', { name: m.choice.text('C') }), 'new');
		await waitFor(() => expect(save).toHaveBeenCalledTimes(1), { timeout: 3500 });
		await user.click(screen.getByRole('button', { name: m.choice.actions('C') }));
		await user.click(await screen.findByRole('button', { name: m.fields.moveUp }));
		await user.type(screen.getByDisplayValue('new'), ' edit');
		await user.click(add);
		await user.type(screen.getByRole('textbox', { name: m.choice.text('D') }), 'new');
		finish();
		await waitFor(() => expect(save).toHaveBeenCalledTimes(2), { timeout: 3500 });
		const second = save.mock.calls[1][1];
		expect(second.expectedDraftVersion).toBe(42);
		expect(second.questions[0].answers).toMatchObject([
			{ id: 11, text: 'A' },
			{ id: 22, text: 'new edit' },
			{ id: 12, text: 'B' },
			{ id: null, text: 'new' },
		]);
		expect(JSON.stringify(second)).not.toContain('clientKey');
	}, 10_000); // Two autosave cycles, each with a 3.5s wait budget.

	it('does not reuse a neighbouring ID when an omitted variant is filled after autosave', async () => {
		const user = userEvent.setup();
		const draft = await quizStudioApi.getDraft(15);
		draft.questions[0].questionType = 'FillInTheBlank';
		draft.questions[0].answers[1].isCorrect = true;
		vi.mocked(quizStudioApi.getDraft).mockResolvedValue(draft);
		const save = vi
			.spyOn(quizStudioApi, 'saveDraft')
			.mockImplementation(async (_, request) => ({
				id: 15,
				draftVersion: 42,
				status: 'Draft',
				publishedId: null,
				hasUnpublishedChanges: true,
				questions: [
					{ id: 1, answerIds: request.questions[0].answers.map((a) => a.id ?? 13) },
				],
			}));
		renderEditStudio();
		await user.click(await screen.findByDisplayValue('A'));
		await user.keyboard('{Enter}');
		const spare = document.activeElement;
		expect(spare).toHaveValue('');
		await waitFor(() => expect(save).toHaveBeenCalledTimes(1), { timeout: 3500 });
		expect(save.mock.calls[0][1].questions[0].answers.map((a) => a.id)).toEqual([11, 12]);
		await user.type(spare as HTMLInputElement, 'C');
		await waitFor(() => expect(save).toHaveBeenCalledTimes(2), { timeout: 3500 });
		expect(save.mock.calls[1][1].questions[0].answers.map((a) => [a.id, a.text])).toEqual([
			[11, 'A'],
			[null, 'C'],
			[12, 'B'],
		]);
	});

	it('keeps responses across preview navigation and restores focus without saving', async () => {
		const user = userEvent.setup();
		const m = QUIZ_STUDIO_MESSAGES;
		const draft = await quizStudioApi.getDraft(15);
		const first = draft.questions[0];
		draft.questions.push({
			...first,
			id: 2,
			text: 'Fill this gap',
			questionType: 'FillInTheBlank',
			answers: [{ ...first.answers[0], id: 21, text: 'Private variant' }],
		});
		vi.mocked(quizStudioApi.getDraft).mockResolvedValue(draft);
		const save = vi.spyOn(quizStudioApi, 'saveDraft');
		renderEditStudio();
		await screen.findByDisplayValue('Q1');
		const trigger = screen.getByRole('button', { name: m.previewButton });
		await user.click(trigger);
		const dialog = within(await screen.findByRole('dialog'));
		await user.click(dialog.getByText('B'));
		await user.click(dialog.getByRole('button', { name: m.preview.next }));
		await waitFor(() => expect(dialog.getByText(m.preview.progress(2, 2))).toHaveFocus());
		expect(dialog.queryByText('Private variant')).toBeNull();
		await user.type(dialog.getByRole('textbox'), 'My guess');
		await user.click(dialog.getByRole('button', { name: m.preview.previous }));
		expect(dialog.getByText('B').closest('button')).toHaveAttribute('aria-pressed', 'true');
		await user.click(dialog.getByRole('button', { name: m.preview.next }));
		expect(dialog.getByRole('textbox')).toHaveValue('My guess');
		await user.keyboard('{Escape}');
		await waitFor(() => expect(trigger).toHaveFocus());
		expect(screen.getByRole('radio', { name: m.choice.correct('A') })).toBeChecked();
		expect(save).not.toHaveBeenCalled();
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
		expect(
			screen.getByRole('radio', { name: QUIZ_STUDIO_MESSAGES.choice.correct('A') }),
		).toBeChecked();
		await user.click(open);
		const reopened = await screen.findByRole('dialog');
		expect(within(reopened).getByText('B').closest('button')).toHaveAttribute(
			'aria-pressed',
			'false',
		);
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

	it('cancels exam changes without rolling back the question or header', async () => {
		const user = userEvent.setup();
		renderEditStudio();
		const m = QUIZ_STUDIO_MESSAGES;
		fireEvent.change(await screen.findByDisplayValue('Q1'), {
			target: { value: 'Keep this question' },
		});
		const open = () => user.click(screen.getByRole('radio', { name: m.settings }));
		await open();
		await user.click(screen.getByRole('checkbox', { name: 'Max attempts (1–1000)' }));
		expect(screen.getByRole('checkbox', { name: 'Require sign-in' })).toBeChecked();
		fireEvent.change(screen.getByDisplayValue('Draft Quiz'), {
			target: { value: 'Updated title' },
		});
		await user.click(screen.getByRole('button', { name: 'Cancel' }));
		expect(screen.getByDisplayValue('Keep this question')).toBeVisible();
		expect(screen.getByDisplayValue('Updated title')).toBeVisible();
		await open();
		expect(screen.getByRole('checkbox', { name: 'Max attempts (1–1000)' })).not.toBeChecked();
		expect(screen.getByRole('checkbox', { name: 'Require sign-in' })).not.toBeChecked();
	});
	it('attaches the uploaded cover to a draft and removes it without deleting the published asset', async () => {
		const upload = vi.spyOn(quizStudioApi, 'uploadThumbnail').mockResolvedValue({
			thumbnailUrl: 'https://example.test/cover.png',
		});
		const remove = vi.spyOn(quizStudioApi, 'deleteThumbnail').mockResolvedValue(undefined);
		const user = userEvent.setup();
		renderEditStudio();
		await user.click(await screen.findByRole('radio', { name: QUIZ_STUDIO_MESSAGES.settings }));
		const file = new File(['cover'], 'cover.png', { type: 'image/png' });
		fireEvent.change(document.querySelector('input[type="file"][accept*="image/webp"]')!, {
			target: { files: [file] },
		});
		expect(upload).toHaveBeenCalledWith(file);
		const button = screen.getByRole('button', { name: 'Remove cover' });
		await waitFor(() => expect(button).toBeEnabled());
		await user.click(button);
		expect(button).toBeDisabled();
		expect(remove).not.toHaveBeenCalled();
	});
	it('saves attempt and authentication rules together with Ctrl+S', async () => {
		const save = vi.spyOn(quizStudioApi, 'saveDraft').mockResolvedValue({
			id: 15,
			draftVersion: 42,
			status: 'Draft',
			publishedId: null,
			hasUnpublishedChanges: true,
			questions: [{ id: 1, answerIds: [11, 12] }],
		});
		const user = userEvent.setup();
		renderEditStudio();
		await user.click(await screen.findByRole('radio', { name: QUIZ_STUDIO_MESSAGES.settings }));
		await user.click(screen.getByRole('checkbox', { name: 'Max attempts (1–1000)' }));
		await user.keyboard('{Control>}s{/Control}');
		await waitFor(() =>
			expect(save).toHaveBeenCalledWith(
				15,
				expect.objectContaining({
					examSettings: expect.objectContaining({ maxAttempts: 1, requireLogin: true }),
				}),
			),
		);
	});
	it('opens quiz settings on demand and returns to the same question', async () => {
		const user = userEvent.setup();
		renderEditStudio();
		const question = await screen.findByDisplayValue('Q1');
		const name = QUIZ_STUDIO_MESSAGES.settings;
		expect(
			screen.queryByRole('heading', { name: /Quiz settings & publishing/i }),
		).not.toBeInTheDocument();
		expect(screen.queryByRole('button', { name: QUIZ_STUDIO_MESSAGES.actions })).toBeNull();
		await user.click(
			screen.getByRole('button', { name: QUIZ_STUDIO_MESSAGES.checkBeforePublish }),
		);
		expect(
			await screen.findByRole('button', { name: QUIZ_STUDIO_MESSAGES.aiGenerateButton }),
		).toBeVisible();
		await user.keyboard('{Escape}');
		await waitFor(() =>
			expect(
				screen.queryByRole('button', { name: QUIZ_STUDIO_MESSAGES.aiGenerateButton }),
			).toBeNull(),
		);
		const visibility = screen.getByRole('checkbox', {
			name: QUIZ_STUDIO_MESSAGES.fields.visibility,
		});
		expect(visibility).toBeChecked();
		await user.click(visibility);
		expect(visibility).toBeChecked();
		await user.click(
			within(await screen.findByRole('alertdialog')).getByRole('button', {
				name: /Make private|Đặt riêng tư/i,
			}),
		);
		await waitFor(() => expect(visibility).not.toBeChecked());
		await user.click(screen.getByRole('radio', { name }));
		expect(
			await screen.findByRole('heading', { name: /Quiz settings & publishing/i }),
		).toBeInTheDocument();
		await user.click(screen.getByRole('radio', { name: QUIZ_STUDIO_MESSAGES.studioEditor }));
		await waitFor(() =>
			expect(
				screen.queryByRole('heading', { name: /Quiz settings & publishing/i }),
			).not.toBeInTheDocument(),
		);
		expect(screen.getByDisplayValue('Q1')).toHaveValue((question as HTMLTextAreaElement).value);
	});

	it('restores a removed question with its answers before autosave', async () => {
		const user = userEvent.setup();
		renderEditStudio();
		await screen.findByDisplayValue('Q1');
		await user.click(
			screen.getByRole('button', { name: QUIZ_STUDIO_MESSAGES.addQuestionButton }),
		);
		await user.click(screen.getByRole('button', { name: /1.*Q1/ }));
		await user.click(
			screen.getByRole('button', { name: QUIZ_STUDIO_MESSAGES.removeQuestionButton }),
		);
		await user.click(
			within(await screen.findByRole('alertdialog')).getByRole('button', {
				name: QUIZ_STUDIO_MESSAGES.removeQuestionButton,
			}),
		);
		await waitFor(() =>
			expect(screen.getByRole('textbox', { name: 'Question' })).toHaveFocus(),
		);
		await user.click(screen.getByRole('button', { name: QUIZ_STUDIO_MESSAGES.undo }));
		await waitFor(() => expect(screen.getByDisplayValue('Q1')).toHaveFocus());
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
		screen.getByRole('button', { current: 'step' }).focus();
		await user.keyboard('{Alt>}{ArrowUp}{/Alt}');
		await waitFor(() => expect(screen.getByRole('button', { current: 'step' })).toHaveFocus());
		await user.click(screen.getByRole('button', { name: /2.*Q1/ }));
		expect(screen.getByDisplayValue('Q1')).toBeInTheDocument();
	});
	it('autosaves an edit to a zero-minute quiz without changing its untimed value', async () => {
		const user = userEvent.setup();
		const draft = await quizStudioApi.getDraft(15);
		draft.timeMinutes = 0;
		vi.mocked(quizStudioApi.getDraft).mockResolvedValue(draft);
		const save = vi.spyOn(quizStudioApi, 'saveDraft').mockResolvedValue({
			id: 15,
			draftVersion: 42,
			status: 'Draft',
			publishedId: null,
			hasUnpublishedChanges: true,
			questions: [{ id: 1, answerIds: [11, 12] }],
		});
		renderEditStudio();
		await user.type(await screen.findByDisplayValue('Q1'), ' edited');
		await waitFor(() => expect(save).toHaveBeenCalledTimes(1), { timeout: 3500 });
		expect(save.mock.calls[0][1]).toMatchObject({
			timeMinutes: 0,
			questions: [{ id: 1, text: 'Q1 edited' }],
		});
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
		expect(save).toHaveBeenLastCalledWith(
			15,
			expect.objectContaining({
				title: 'Draft Quiz A B',
				expectedDraftVersion: 42,
			}),
		);
		expect(title).toHaveValue('Draft Quiz A B');
		expect(quizStudioApi.getDraft).toHaveBeenCalledTimes(1);
	});
	it('links an autosave error to the submitted variant after a filtered gap without taking focus', async () => {
		const draft = await quizStudioApi.getDraft(15);
		draft.questions[0].questionType = 'FillInTheBlank';
		vi.mocked(quizStudioApi.getDraft).mockResolvedValue(draft);
		vi.spyOn(quizStudioApi, 'saveDraft').mockRejectedValue(
			new ApiError({
				status: 400,
				title: 'Validation',
				message: 'Invalid draft',
				fieldErrors: { 'Questions[0].Answers[1].Text': ['Review this variant'] },
			}),
		);
		const user = userEvent.setup();
		renderEditStudio();
		await user.click(await screen.findByDisplayValue('A'));
		await user.keyboard('{Enter}');
		const spare = document.activeElement;
		const third = screen.getByDisplayValue('B');
		await waitFor(() => expect(third).toHaveAccessibleDescription('Review this variant'), {
			timeout: 3500,
		});
		expect(spare).toHaveFocus();
		expect(spare).not.toHaveAttribute('aria-invalid');
		await user.type(third, ' corrected');
		expect(third).not.toHaveAttribute('aria-invalid');
	});

	it('reveals an advanced autosave error without stealing focus from the author', async () => {
		const user = userEvent.setup();
		vi.spyOn(quizStudioApi, 'saveDraft').mockRejectedValue(
			new ApiError({
				status: 400,
				title: 'Validation',
				message: 'Invalid draft',
				fieldErrors: { 'Questions[0].AudioUrl': ['Invalid audio link'] },
			}),
		);
		renderEditStudio();
		const question = await screen.findByDisplayValue('Q1');
		await user.type(question, ' edit');
		expect(await screen.findByText('Invalid audio link', {}, { timeout: 3500 })).toBeVisible();
		expect(question).toHaveFocus();
		expect(
			screen.getByRole('textbox', { name: QUIZ_STUDIO_MESSAGES.fields.audioUrl }),
		).toHaveAccessibleDescription('Invalid audio link');
	});

	it('keeps edits and asks before reloading after the server swaps existing IDs', async () => {
		const user = userEvent.setup();
		const m = QUIZ_STUDIO_MESSAGES;
		const save = vi.spyOn(quizStudioApi, 'saveDraft').mockResolvedValue({
			id: 15,
			draftVersion: 42,
			status: 'Draft',
			publishedId: null,
			hasUnpublishedChanges: true,
			questions: [{ id: 1, answerIds: [12, 11] }],
		});
		renderEditStudio();
		await user.type(await screen.findByDisplayValue('Q1'), ' edited');
		expect(await screen.findByRole('alert', {}, { timeout: 3500 })).toHaveTextContent(
			m.inconsistentIds,
		);
		await user.click(screen.getByRole('button', { name: m.reloadDraftButton }));
		expect(await screen.findByRole('alertdialog')).toHaveTextContent(m.reloadWarning);
		await user.keyboard('{Escape}');
		await waitFor(() => expect(screen.queryByRole('alertdialog')).toBeNull());
		expect(screen.getByDisplayValue('Q1 edited')).toBeVisible();
		expect(quizStudioApi.getDraft).toHaveBeenCalledTimes(1);
		expect(save).toHaveBeenCalledTimes(1);
	});

	it('preserves local edits until reload is confirmed after a 409 conflict', async () => {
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
		expect(await screen.findByRole('alert', {}, { timeout: 3500 })).toHaveTextContent(
			QUIZ_STUDIO_MESSAGES.staleDraftBanner,
		);
		const m = QUIZ_STUDIO_MESSAGES;
		const reload = screen.getByRole('button', { name: m.reloadDraftButton });
		await user.click(reload);
		expect(await screen.findByRole('alertdialog')).toHaveTextContent(m.reloadWarning);
		await user.keyboard('{Escape}');
		await waitFor(() => expect(screen.queryByRole('alertdialog')).toBeNull());
		expect(screen.getByDisplayValue('Draft Quiz changed')).toBeVisible();
		expect(quizStudioApi.getDraft).toHaveBeenCalledTimes(1);
		await user.click(reload);
		const dialog = await screen.findByRole('alertdialog');
		await user.click(within(dialog).getByRole('button', { name: m.reloadDraftButton }));
		expect(await screen.findByDisplayValue('Draft Quiz')).toBeVisible();
		expect(quizStudioApi.getDraft).toHaveBeenCalledTimes(2);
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
	it('hides draft guidance when the published version is current', async () => {
		const m = QUIZ_STUDIO_MESSAGES;
		const draft = await quizStudioApi.getDraft(15);
		vi.mocked(quizStudioApi.getDraft).mockResolvedValue({
			...draft,
			status: 'Published',
			publishedId: 23,
			hasUnpublishedChanges: false,
			publishedAt: '2026-12-13T00:00:01Z',
		});
		renderEditStudio();
		await screen.findByDisplayValue('Draft Quiz');
		expect(screen.getByRole('button', { name: m.publishButton })).toBeDisabled();
		expect(screen.queryByText(m.ready)).not.toBeInTheDocument();
		expect(screen.queryByText(m.pending)).not.toBeInTheDocument();
		expect(screen.getByText(new RegExp(m.lastPublished))).toBeVisible();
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
			await screen.findByRole('heading', { name: /Quiz settings & publishing/i }),
		).toBeInTheDocument();
		expect(screen.getByText(/The quiz subject is inactive\./)).toBeInTheDocument();
		expect(publish).not.toHaveBeenCalled();
	});

	it('hides red inline errors and shows neutral checklist label on untouched new draft', async () => {
		const queryClient = new QueryClient({
			defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
		});
		const router = createMemoryRouter(
			[{ path: '/quizzes/create', element: <QuizStudioContainer mode="create" /> }],
			{ initialEntries: ['/quizzes/create'] },
		);
		render(
			<QueryClientProvider client={queryClient}>
				<RouterProvider router={router} />
			</QueryClientProvider>,
		);

		expect(
			await screen.findByRole('button', { name: QUIZ_STUDIO_MESSAGES.checkBeforePublish }),
		).toBeInTheDocument();
		expect(
			screen.queryByRole('button', { name: QUIZ_STUDIO_MESSAGES.issues(5) }),
		).not.toBeInTheDocument();
		expect(document.querySelectorAll('[aria-invalid="true"]')).toHaveLength(0);

		const user = userEvent.setup();
		await user.click(screen.getByRole('button', { name: QUIZ_STUDIO_MESSAGES.publishButton }));
		const title = screen.getByRole('textbox', { name: QUIZ_STUDIO_MESSAGES.fields.title });
		await waitFor(() => expect(title).toHaveFocus());
		expect(title).toHaveAttribute('aria-invalid', 'true');
		expect(document.querySelectorAll('[aria-invalid="true"]')).toHaveLength(1);

		await user.click(screen.getByRole('button', { name: QUIZ_STUDIO_MESSAGES.issues(5) }));
		await user.click(screen.getByRole('button', { name: 'An answer must have text.' }));
		const first = screen.getByRole('textbox', { name: QUIZ_STUDIO_MESSAGES.choice.text('A') });
		await waitFor(() => expect(first).toHaveFocus());
		expect(first).toHaveAccessibleDescription('An answer must have text.');
		expect(document.querySelectorAll('[aria-invalid="true"]')).toHaveLength(1);
		await user.type(first, 'Paris');
		expect(first).not.toHaveAttribute('aria-invalid');
	});

	it.each(['checklist', 'group', 'shortcut', 'tab away'])(
		'handles delayed grade focus via %s',
		async (scenario) => {
			const user = userEvent.setup();
			vi.spyOn(curriculumApi, 'listCurriculums').mockResolvedValue([
				{
					id: 1,
					code: 'VN-MOET',
					name: 'VN MOET',
					countryCode: 'VN',
					description: null,
					displayOrder: 1,
					isActive: true,
					gradeCount: 1,
					createdAt: '2026-12-01T00:00:00Z',
				},
			]);
			let releaseGrades!: () => void;
			const loading = new Promise<void>((resolve) => {
				releaseGrades = resolve;
			});
			const gradesSpy = vi.spyOn(curriculumApi, 'listGrades').mockImplementation(async () => {
				await loading;
				return grades;
			});
			const grades: Awaited<ReturnType<typeof curriculumApi.listGrades>> = [
				{
					id: 10,
					curriculumId: 1,
					curriculumCode: 'VN-MOET',
					educationStage: 'Primary',
					code: 'G1',
					name: 'Grade 1',
					slug: 'grade-1',
					displayOrder: 1,
					isActive: true,
					subjectCount: 1,
					createdAt: '2026-12-01T00:00:00Z',
				},
			];

			const queryClient = new QueryClient({
				defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
			});
			const router = createMemoryRouter(
				[{ path: '/quizzes/create', element: <QuizStudioContainer mode="create" /> }],
				{ initialEntries: ['/quizzes/create'] },
			);
			render(
				<QueryClientProvider client={queryClient}>
					<RouterProvider router={router} />
				</QueryClientProvider>,
			);

			if (scenario === 'checklist' || scenario === 'group') {
				await user.click(
					await screen.findByRole('button', { name: QUIZ_STUDIO_MESSAGES.publishButton }),
				);
				await user.click(
					await screen.findByRole('button', { name: QUIZ_STUDIO_MESSAGES.issues(5) }),
				);
				const name =
					scenario === 'group'
						? QUIZ_STUDIO_MESSAGES.publishErrorGroup(null)
						: /Select a subject|Chọn môn học/i;
				await user.click(await screen.findByRole('button', { name }));
			} else {
				await user.keyboard('{Control>}k{/Control}');
				await user.click(
					within(await screen.findByRole('listbox')).getByText(
						QUIZ_STUDIO_MESSAGES.settings,
					),
				);
			}
			await waitFor(() =>
				expect(document.getElementById('studio-settings-heading')).toHaveFocus(),
			);
			await waitFor(() => expect(gradesSpy).toHaveBeenCalled());
			const grade = document.getElementById('studio-grade');
			expect(grade).toBeDisabled();
			if (scenario === 'tab away') await user.tab();
			const expected = scenario === 'tab away' ? document.activeElement : grade;
			releaseGrades();
			await waitFor(() => expect(grade).toBeEnabled());
			expect(expected).toHaveFocus();
		},
	);

	it('only reports saved after the latest edited content is confirmed by the server', async () => {
		const user = userEvent.setup();
		const resolvers: Array<
			(value: {
				id: number;
				draftVersion: number;
				status: 'Draft';
				publishedId: null;
				hasUnpublishedChanges: boolean;
				questions: Array<{ id: number; answerIds: number[] }>;
			}) => void
		> = [];

		const saveSpy = vi.spyOn(quizStudioApi, 'saveDraft').mockImplementation(
			() =>
				new Promise((resolve) => {
					resolvers.push(resolve);
				}),
		);

		renderEditStudio();
		const titleInput = await screen.findByDisplayValue('Draft Quiz');
		await user.type(titleInput, ' A');

		// While save A is in flight, input stays enabled and UI shows saving (not saved).
		await waitFor(() => expect(saveSpy).toHaveBeenCalledTimes(1), { timeout: 2500 });
		expect(titleInput).toBeEnabled();
		expect(screen.getByText(new RegExp(QUIZ_STUDIO_MESSAGES.saving))).toBeInTheDocument();
		expect(screen.queryByText(new RegExp(QUIZ_STUDIO_MESSAGES.saved))).not.toBeInTheDocument();

		// Continue editing while A is in flight.
		await user.type(titleInput, 'B');

		// Resolve A -> must keep 'Draft Quiz AB', NOT show saved, and schedule save B.
		resolvers[0]({
			id: 15,
			draftVersion: 2,
			status: 'Draft',
			publishedId: null,
			hasUnpublishedChanges: true,
			questions: [{ id: 1, answerIds: [11, 12] }],
		});

		await waitFor(() => expect(titleInput).toHaveValue('Draft Quiz AB'));
		expect(screen.queryByText(/Unsaved changes|Chưa lưu$/)).toBeNull();
		expect(screen.queryByText(new RegExp(QUIZ_STUDIO_MESSAGES.saved))).not.toBeInTheDocument();

		await waitFor(() => expect(saveSpy).toHaveBeenCalledTimes(2), { timeout: 2500 });
		expect(saveSpy.mock.calls[1][1].title).toBe('Draft Quiz AB');
		expect(screen.getByText(new RegExp(QUIZ_STUDIO_MESSAGES.saving))).toBeInTheDocument();
		expect(screen.queryByText(new RegExp(QUIZ_STUDIO_MESSAGES.saved))).not.toBeInTheDocument();

		resolvers[1]({
			id: 15,
			draftVersion: 3,
			status: 'Draft',
			publishedId: null,
			hasUnpublishedChanges: true,
			questions: [{ id: 1, answerIds: [11, 12] }],
		});

		await waitFor(() => {
			expect(screen.getByText(new RegExp(QUIZ_STUDIO_MESSAGES.saved))).toBeInTheDocument();
		});
	});

	it('keeps newer edits and shows stale conflict banner without reporting saved on in-flight 409', async () => {
		const user = userEvent.setup();
		let rejectSave!: (err: unknown) => void;
		const saveSpy = vi.spyOn(quizStudioApi, 'saveDraft').mockImplementation(
			() =>
				new Promise((_, reject) => {
					rejectSave = reject;
				}),
		);

		renderEditStudio();
		const titleInput = await screen.findByDisplayValue('Draft Quiz');
		await user.type(titleInput, ' C');
		await waitFor(() => expect(saveSpy).toHaveBeenCalledTimes(1), { timeout: 2500 });
		await user.type(titleInput, 'D');

		rejectSave(
			new ApiError({
				title: 'Conflict',
				message: 'Stale draft',
				status: 409,
				isNetworkError: false,
			}),
		);

		expect(await screen.findByRole('alert')).toHaveTextContent(
			QUIZ_STUDIO_MESSAGES.staleDraftBanner,
		);
		expect(
			screen.getByRole('button', { name: QUIZ_STUDIO_MESSAGES.reloadDraftButton }),
		).toBeInTheDocument();
		expect(titleInput).toHaveValue('Draft Quiz CD');
		expect(screen.queryByText(new RegExp(QUIZ_STUDIO_MESSAGES.saved))).not.toBeInTheDocument();
	});

	it('keeps newer edits and shows failure state when an in-flight save fails', async () => {
		const user = userEvent.setup();
		let rejectSave!: (err: unknown) => void;
		const saveSpy = vi.spyOn(quizStudioApi, 'saveDraft').mockImplementation(
			() =>
				new Promise((_, reject) => {
					rejectSave = reject;
				}),
		);

		renderEditStudio();
		const titleInput = await screen.findByDisplayValue('Draft Quiz');
		await user.type(titleInput, ' X');
		await waitFor(() => expect(saveSpy).toHaveBeenCalledTimes(1), { timeout: 2500 });
		await user.type(titleInput, 'Y');

		rejectSave(
			new ApiError({
				title: 'Server error',
				message: 'Server error',
				status: 500,
				isNetworkError: false,
			}),
		);

		await waitFor(() => {
			expect(
				screen.getAllByText(new RegExp(QUIZ_STUDIO_MESSAGES.saveFailed)).length,
			).toBeGreaterThan(0);
		});
		expect(screen.getByRole('alert')).toHaveTextContent(QUIZ_STUDIO_MESSAGES.saveFailed);
		expect(screen.queryByText(QUIZ_STUDIO_MESSAGES.ready)).toBeNull();
		expect(screen.getByRole('button', { name: QUIZ_STUDIO_MESSAGES.retrySave })).toBeEnabled();
		expect(titleInput).toHaveValue('Draft Quiz XY');
		expect(screen.queryByText(new RegExp(QUIZ_STUDIO_MESSAGES.saved))).not.toBeInTheDocument();
	});

	it('does not block background autosave when preview is open and makes no submit requests', async () => {
		const user = userEvent.setup();
		const saveSpy = vi.spyOn(quizStudioApi, 'saveDraft').mockResolvedValue({
			id: 15,
			draftVersion: 2,
			status: 'Draft',
			publishedId: null,
			hasUnpublishedChanges: true,
			questions: [{ id: 1, answerIds: [11, 12] }],
		});

		renderEditStudio();
		const titleInput = await screen.findByDisplayValue('Draft Quiz');
		await user.type(titleInput, ' preview');
		await user.click(screen.getByRole('button', { name: QUIZ_STUDIO_MESSAGES.previewButton }));

		await waitFor(() => expect(saveSpy).toHaveBeenCalledTimes(1), { timeout: 2500 });
		expect(screen.getByRole('dialog')).toBeInTheDocument();
	});

	it('keeps the badge hidden before publish even after autosave resets dirty in create mode', async () => {
		const user = userEvent.setup();
		vi.spyOn(curriculumApi, 'listCurriculums').mockResolvedValue([
			{
				id: 1,
				code: 'VN-MOET',
				name: 'VN MOET',
				countryCode: 'VN',
				description: null,
				displayOrder: 1,
				isActive: true,
				gradeCount: 1,
				createdAt: '2026-12-01T00:00:00Z',
			},
		]);
		vi.spyOn(curriculumApi, 'listGrades').mockResolvedValue([
			{
				id: 10,
				curriculumId: 1,
				curriculumCode: 'VN-MOET',
				educationStage: 'Primary',
				code: 'G1',
				name: 'Grade 1',
				slug: 'grade-1',
				displayOrder: 1,
				isActive: true,
				subjectCount: 1,
				createdAt: '2026-12-01T00:00:00Z',
			},
		]);
		vi.spyOn(curriculumApi, 'listGradeSubjects').mockResolvedValue([
			{
				id: 3,
				gradeId: 10,
				gradeName: 'Grade 1',
				curriculumId: 1,
				educationStage: 'Primary',
				name: 'Mathematics',
				slug: 'mathematics',
				description: null,
				icon: null,
				colorPreset: 'blue',
				displayOrder: 1,
				isFeatured: false,
				isActive: true,
				topicCount: 0,
				createdAt: '2026-12-01T00:00:00Z',
			},
		]);
		const saveSpy = vi.spyOn(quizStudioApi, 'createDraft').mockResolvedValue({
			id: 99,
			draftVersion: 1,
			status: 'Draft',
			publishedId: null,
			hasUnpublishedChanges: true,
			questions: [],
		});

		const queryClient = new QueryClient({
			defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
		});
		const router = createMemoryRouter(
			[{ path: '/quizzes/create', element: <QuizStudioContainer mode="create" /> }],
			{ initialEntries: ['/quizzes/create'] },
		);
		render(
			<QueryClientProvider client={queryClient}>
				<RouterProvider router={router} />
			</QueryClientProvider>,
		);

		expect(
			await screen.findByRole('button', { name: QUIZ_STUDIO_MESSAGES.checkBeforePublish }),
		).toBeInTheDocument();

		await user.type(screen.getByLabelText(QUIZ_STUDIO_MESSAGES.fields.title), 'New Quiz');
		await user.click(screen.getByRole('radio', { name: QUIZ_STUDIO_MESSAGES.settings }));
		{
			const item = await screen.findByRole('option', { name: /Grade 1|Lớp 1/i });
			await user.click(item);
		}
		{
			const item = await screen.findByRole('option', { name: /Mathematics|Toán/i });
			await user.click(item);
		}

		// Autosave completes and resets form.isDirty to false, but Question 1 still has 3 issues.
		await waitFor(() => expect(saveSpy).toHaveBeenCalledTimes(1), { timeout: 2500 });
		await waitFor(() => {
			expect(screen.getByText(new RegExp(QUIZ_STUDIO_MESSAGES.saved))).toBeInTheDocument();
		});
		expect(
			screen.getByRole('button', { name: QUIZ_STUDIO_MESSAGES.checkBeforePublish }),
		).toBeVisible();
		expect(screen.queryByRole('button', { name: QUIZ_STUDIO_MESSAGES.issues(3) })).toBeNull();
	});
});
