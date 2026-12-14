import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createMemoryRouter, Link, Outlet, RouterProvider } from 'react-router-dom';
import { afterEach, afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { quizzesApi } from '../api/quizzes.api';
import { ARCADE_MESSAGES as A, TAKE_QUIZ_MESSAGES } from '../configurations/messages.const';
import type { TakeQuizResponse } from '../models/response/quiz.response';
import { TakeQuizContainer } from './take-quiz.container';

const SAMPLE_QUIZ: TakeQuizResponse = {
	id: 10,
	title: 'Basics of React',
	description: 'Test your React knowledge',
	createdAt: '2026-12-01T00:00:00Z',
	updatedAt: null,
	publishedAt: '2026-12-02T00:00:00Z',
	publishedId: 55,
	thumbnail: null,
	timeMinutes: 10,
	questionCount: 1,
	difficulty: 'Beginner',
	passingScore: 70,
	isPublic: true,
	status: 'Published',
	rating: 4.5,
	completions: 12,
	educationStage: 'UpperSecondary',
	curriculumId: null,
	gradeId: null,
	subjectId: 1,
	subjectName: 'Frontend',
	subjectSlug: 'frontend',
	primaryTopicId: null,
	primaryTopicName: null,
	owner: {
		id: 2,
		email: null,
		userName: 'alice',
		displayName: 'Alice',
		avatarUrl: '',
		phoneNumber: null,
		role: 'User',
		createdAt: '2026-12-01T00:00:00Z',
	},
	tags: ['react'],
	questions: [
		{
			id: 100,
			text: 'What hook manages local state?',
			questionType: 'SingleChoice',
			contentFormat: 'PlainText',
			points: 10,
			timeLimitSeconds: null,
			imageUrl: null,
			audioUrl: null,
			matchOptions: [],
			answers: [
				{ id: 1001, text: 'useState' },
				{ id: 1002, text: 'useMemo' },
			],
		},
	],
};

function renderTakeQuiz(search = '') {
	const queryClient = new QueryClient({
		defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
	});
	// useBlocker needs a data router.
	const router = createMemoryRouter(
		[
			{
				element: (
					<>
						<Link to="/library">Library</Link>
						<Outlet />
					</>
				),
				children: [
					{ path: '/quizzes/:quizId/take', element: <TakeQuizContainer /> },
					{
						path: '/quizzes/:quizId/results/:resultId',
						element: <div>Results Screen</div>,
					},
					{ path: '/library', element: <div>Library Screen</div> },
				],
			},
		],
		{ initialEntries: ['/quizzes/10/take' + search] },
	);
	return render(
		<QueryClientProvider client={queryClient}>
			<RouterProvider router={router} />
		</QueryClientProvider>,
	);
}

describe('TakeQuizContainer', () => {
	// A data router builds a fetch Request on each navigation, passing jsdom's AbortSignal, which
	// Node's Request rejects. Navigation here never sends the request, so drop the signal.
	beforeAll(() => {
		const NodeRequest = globalThis.Request;
		vi.stubGlobal(
			'Request',
			class extends NodeRequest {
				constructor(input: RequestInfo | URL, init?: RequestInit) {
					super(input, { ...init, signal: undefined });
				}
			},
		);
	});
	afterAll(() => vi.unstubAllGlobals());

	beforeEach(() => {
		vi.restoreAllMocks();
		vi.spyOn(quizzesApi, 'getById').mockResolvedValue(SAMPLE_QUIZ);
	});

	afterEach(() => {
		vi.unstubAllEnvs();
		localStorage.removeItem('quizmate.arcade.disabled');
	});

	it('keeps timed and pinned practice in Classic even in the pilot', async () => {
		vi.stubEnv('VITE_ARCADE_PILOT', 'true');
		const timed = renderTakeQuiz();
		expect(await screen.findByRole('radio', { name: 'useState' })).toBeInTheDocument();
		timed.unmount();
		vi.mocked(quizzesApi.getById).mockResolvedValue({ ...SAMPLE_QUIZ, timeMinutes: null });
		renderTakeQuiz('?publishedId=55');
		expect(await screen.findByRole('radio', { name: 'useState' })).toBeInTheDocument();
	});

	it('requires explicit confirmation again after moving a Timeline card', async () => {
		vi.stubEnv('VITE_ARCADE_PILOT', 'true');
		const user = userEvent.setup();
		const submit = vi.spyOn(quizzesApi, 'submitResult').mockResolvedValue(901);
		vi.mocked(quizzesApi.getById).mockResolvedValue({
			...SAMPLE_QUIZ,
			timeMinutes: null,
			questions: [{ ...SAMPLE_QUIZ.questions[0], questionType: 'Ordering' }],
		});
		renderTakeQuiz();
		await user.click(await screen.findByRole('button', { name: /Timeline/ }));
		await user.click(screen.getByRole('button', { name: A.start }));
		await user.click(await screen.findByRole('button', { name: A.confirm }));
		expect(screen.getByText(A.saved)).toBeInTheDocument();
		await user.click(await screen.findByRole('button', { name: 'Move useState up' }));
		expect(screen.queryByText(A.saved)).not.toBeInTheDocument();
		async function submitFromMap() {
			await user.click(screen.getByRole('button', { name: TAKE_QUIZ_MESSAGES.review }));
			await user.click(
				await screen.findByRole('button', { name: TAKE_QUIZ_MESSAGES.submitButton }),
			);
		}
		await submitFromMap();
		expect(submit).not.toHaveBeenCalled();
		await user.click(await screen.findByRole('button', { name: A.confirm }));
		await submitFromMap();
		await screen.findByText('Results Screen');
		expect(submit).toHaveBeenCalledTimes(1);
		expect(submit).toHaveBeenCalledWith(
			expect.objectContaining({
				quizId: 10,
				publishedId: 55,
				resultAnswers: [{ questionId: 100, orderedAnswerIds: [1001, 1002] }],
			}),
		);
	});

	it('submits original pairs and gate IDs after revisiting a mixed round', async () => {
		vi.stubEnv('VITE_ARCADE_PILOT', 'true');
		const user = userEvent.setup();
		const submit = vi.spyOn(quizzesApi, 'submitResult').mockResolvedValue(902);
		vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
		const choice = SAMPLE_QUIZ.questions[0];
		vi.mocked(quizzesApi.getById).mockResolvedValue({
			...SAMPLE_QUIZ,
			timeMinutes: null,
			questionCount: 2,
			questions: [
				{
					...choice,
					id: 101,
					questionType: 'Matching',
					answers: [
						{ id: 31, text: 'Cat' },
						{ id: 34, text: 'Dog' },
					],
					matchOptions: ['Bark', 'Meow'],
				},
				choice,
			],
		});
		renderTakeQuiz();
		async function click(name: string | RegExp) {
			await user.click(await screen.findByRole('button', { name }));
		}
		await click(/Mixed Play/);
		await click(A.start);
		await click('Cat');
		await click('Meow');
		await click('Dog');
		await click('Bark');
		await click(A.confirm);
		await click(TAKE_QUIZ_MESSAGES.nextButton);
		await click('useState');
		await user.keyboard('{ArrowRight}');
		await click(A.confirm);
		await click(TAKE_QUIZ_MESSAGES.previousButton);
		expect(await screen.findByText(A.saved)).toBeInTheDocument();
		await click(TAKE_QUIZ_MESSAGES.review);
		await click(TAKE_QUIZ_MESSAGES.submitButton);
		await screen.findByText('Results Screen');
		expect(submit).toHaveBeenCalledWith(
			expect.objectContaining({
				resultAnswers: [
					{
						questionId: 101,
						matchingPairs: [
							{ answerId: 31, matchedText: 'Meow' },
							{ answerId: 34, matchedText: 'Bark' },
						],
					},
					{ questionId: 100, answerId: 1002 },
				],
			}),
		);
	});

	it('preserves a Runner draft when the pilot is disabled during play', async () => {
		vi.stubEnv('VITE_ARCADE_PILOT', 'true');
		const user = userEvent.setup();
		vi.mocked(quizzesApi.getById).mockResolvedValue({ ...SAMPLE_QUIZ, timeMinutes: null });
		vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
		renderTakeQuiz();
		await user.click(await screen.findByRole('button', { name: /Knowledge Runner/ }));
		await user.click(screen.getByRole('button', { name: A.start }));
		await user.click(await screen.findByRole('button', { name: 'useMemo' }));
		localStorage.setItem('quizmate.arcade.disabled', 'true');
		window.dispatchEvent(new Event('focus'));
		expect(await screen.findByRole('radio', { name: 'useMemo' })).toBeChecked();
	});

	it('refuses to start another publication for smart practice', async () => {
		renderTakeQuiz('?publishedId=56');
		expect(await screen.findByText(TAKE_QUIZ_MESSAGES.loadErrorTitle)).toBeInTheDocument();
		expect(screen.queryByRole('radio', { name: 'useState' })).not.toBeInTheDocument();
	});
	it('submits without asking when every question is answered, and sends publishedId', async () => {
		const user = userEvent.setup();
		const submitSpy = vi.spyOn(quizzesApi, 'submitResult').mockResolvedValue(901);

		renderTakeQuiz();

		const answerBtn = await screen.findByRole('radio', { name: 'useState' });
		await user.click(answerBtn);
		expect(
			screen.getByRole('button', {
				name: [
					TAKE_QUIZ_MESSAGES.mapLabel,
					TAKE_QUIZ_MESSAGES.questionProgress(1, 1),
					TAKE_QUIZ_MESSAGES.answeredCount(1, 1),
				].join(' '),
			}),
		).toBeInTheDocument();

		await user.click(screen.getByRole('button', { name: TAKE_QUIZ_MESSAGES.review }));
		expect(submitSpy).not.toHaveBeenCalled();
		await user.click(
			await screen.findByRole('button', { name: TAKE_QUIZ_MESSAGES.submitButton }),
		);

		await waitFor(() => {
			expect(screen.getByText('Results Screen')).toBeInTheDocument();
		});
		expect(submitSpy).toHaveBeenCalledWith(
			expect.objectContaining({
				quizId: 10,
				publishedId: 55,
				resultAnswers: [{ questionId: 100, answerId: 1001 }],
			}),
		);
	});

	it('asks before submitting with unanswered questions', async () => {
		const user = userEvent.setup();
		const submitSpy = vi.spyOn(quizzesApi, 'submitResult').mockResolvedValue(902);

		renderTakeQuiz();

		await user.click(await screen.findByRole('button', { name: TAKE_QUIZ_MESSAGES.review }));
		await user.click(
			await screen.findByRole('button', { name: TAKE_QUIZ_MESSAGES.submitButton }),
		);
		expect(
			await screen.findByText(TAKE_QUIZ_MESSAGES.confirmMessageUnanswered(1)),
		).toBeInTheDocument();
		expect(submitSpy).not.toHaveBeenCalled();
	});

	it('preserves flagged choices across navigation and ignores shortcuts in text answers', async () => {
		const user = userEvent.setup();
		vi.spyOn(quizzesApi, 'getById').mockResolvedValue({
			...SAMPLE_QUIZ,
			questionCount: 2,
			questions: [
				...SAMPLE_QUIZ.questions,
				{
					...SAMPLE_QUIZ.questions[0],
					id: 101,
					questionType: 'FillInTheBlank',
					answers: [],
				},
			],
		});
		renderTakeQuiz();
		await screen.findByRole('radio', { name: 'useMemo' });
		await user.keyboard('2f{ArrowRight}');
		const input = await screen.findByRole('textbox');
		await user.type(input, 'af12{ArrowLeft}');
		expect(input).toHaveValue('af12');
		await user.click(screen.getByRole('button', { name: TAKE_QUIZ_MESSAGES.review }));
		await user.click(
			await screen.findByRole('button', {
				name: TAKE_QUIZ_MESSAGES.navigatorQuestionLabel(1, true, true),
			}),
		);
		expect(await screen.findByRole('radio', { name: 'useMemo' })).toBeChecked();
	});

	it('reserves Shift+F for flagging when the sixth answer exists', async () => {
		const user = userEvent.setup();
		vi.spyOn(quizzesApi, 'getById').mockResolvedValue({
			...SAMPLE_QUIZ,
			questions: [
				{
					...SAMPLE_QUIZ.questions[0],
					answers: Array.from({ length: 6 }, (_, i) => ({
						id: 1000 + i,
						text: String(i + 1),
					})),
				},
			],
		});
		renderTakeQuiz();
		const sixth = await screen.findByRole('radio', { name: '6' });
		await user.keyboard('f');
		expect(sixth).toBeChecked();
		await user.keyboard('{Shift>}f{/Shift}');
		expect(
			screen.getByRole('button', { name: TAKE_QUIZ_MESSAGES.unflagButton }),
		).toHaveAttribute('aria-pressed', 'true');
	});

	it('shows a count-down for a timed quiz', async () => {
		renderTakeQuiz();
		expect(await screen.findByText(TAKE_QUIZ_MESSAGES.timeLeft('10:00'))).toBeInTheDocument();
	});

	it('asks before leaving with answers that are not submitted', async () => {
		const user = userEvent.setup();
		renderTakeQuiz();

		await user.click(await screen.findByRole('radio', { name: 'useState' }));
		await user.click(screen.getByRole('link', { name: 'Library' }));

		expect(await screen.findByText(TAKE_QUIZ_MESSAGES.leaveMessage)).toBeInTheDocument();
		await user.click(screen.getByRole('button', { name: TAKE_QUIZ_MESSAGES.leaveConfirm }));
		expect(await screen.findByText('Library Screen')).toBeInTheDocument();
	});
});
