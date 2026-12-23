import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createMemoryRouter, Link, Outlet, RouterProvider } from 'react-router-dom';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiError } from '@/shared/api/api-error';
import * as useSessionModule from '@/shared/auth/use-session';
import { quizzesApi } from '../api/quizzes.api';
import { TAKE_QUIZ_MESSAGES } from '../configurations/messages.const';
import type { TakeQuizResponse } from '../models/response/quiz.response';
import {
	buildSubmissionScopeKey,
	clearPendingSubmission,
	loadPendingSubmission,
	savePendingSubmission,
} from '../utils/pending-submission.utility';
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
		window.sessionStorage.clear();
		vi.spyOn(quizzesApi, 'getById').mockResolvedValue(SAMPLE_QUIZ);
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
					TAKE_QUIZ_MESSAGES.answeredCount(1, 1), '· 100%',
				].join(' '),
			}),
		).toBeInTheDocument();

		await user.click(screen.getByRole('button', { name: TAKE_QUIZ_MESSAGES.review }));
		expect(submitSpy).not.toHaveBeenCalled();
		await user.click(
			within(await screen.findByRole('dialog', {name: TAKE_QUIZ_MESSAGES.navigatorTitle})).getByRole('button', { name: TAKE_QUIZ_MESSAGES.submitButton }),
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
			within(await screen.findByRole('dialog', {name: TAKE_QUIZ_MESSAGES.navigatorTitle})).getByRole('button', { name: TAKE_QUIZ_MESSAGES.submitButton }),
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

	it('recovers committed solo submission after F5 even when quiz was republished with a new publishedId', async () => {
		vi.spyOn(useSessionModule, 'useSession').mockReturnValue({
			user: {
				id: 42,
				email: 's@example.com',
				userName: 'student',
				displayName: 'Student',
				avatarUrl: '',
				phoneNumber: null,
				role: 'Student',
				createdAt: '2026-12-01T00:00:00Z',
			},
			token: 'tok',
			isAuthenticated: true,
			isLoading: false,
			isSessionPaused: false,
			setSession: vi.fn(),
			clearSession: vi.fn(),
		});
		const scopeKey = buildSubmissionScopeKey({ quizId: 10, publishedId: 55 });
		expect(scopeKey).toBe('solo:10');
		const key = '55555555-6666-4777-8888-999999999999';
		savePendingSubmission({
			userId: 42,
			scopeKey,
			clientSubmissionId: key,
			payload: {
				quizId: 10,
				publishedId: 55,
				timeTaken: 21,
				clientSubmissionId: key,
				resultAnswers: [{ questionId: 100, answerId: 1001 }],
			},
			submittedAt: Date.now(),
		});

		const getByIdSpy = vi.spyOn(quizzesApi, 'getById').mockResolvedValue({
			...SAMPLE_QUIZ,
			publishedId: 99,
		});
		const statusSpy = vi.spyOn(quizzesApi, 'getSubmissionStatus').mockResolvedValue({
			status: 'Committed',
			resultId: 301,
		});

		renderTakeQuiz();

		await waitFor(() => {
			expect(statusSpy).toHaveBeenCalledWith(key);
			expect(screen.getByText('Results Screen')).toBeInTheDocument();
		});
		expect(getByIdSpy).not.toHaveBeenCalled();
		expect(loadPendingSubmission(42, scopeKey)).toBeNull();
	});

	it('keeps original key and payload on NotFound after F5 when quiz is archived (404) without hitting LoadError', async () => {
		vi.spyOn(useSessionModule, 'useSession').mockReturnValue({
			user: {
				id: 42,
				email: 's@example.com',
				userName: 'student',
				displayName: 'Student',
				avatarUrl: '',
				phoneNumber: null,
				role: 'Student',
				createdAt: '2026-12-01T00:00:00Z',
			},
			token: 'tok',
			isAuthenticated: true,
			isLoading: false,
			isSessionPaused: false,
			setSession: vi.fn(),
			clearSession: vi.fn(),
		});
		const scopeKey = buildSubmissionScopeKey({ quizId: 10, publishedId: 55 });
		const key = '66666666-7777-4888-8999-000000000000';
		savePendingSubmission({
			userId: 42,
			scopeKey,
			clientSubmissionId: key,
			payload: {
				quizId: 10,
				publishedId: 55,
				timeTaken: 33,
				clientSubmissionId: key,
				resultAnswers: [{ questionId: 100, answerId: 1001 }],
			},
			submittedAt: Date.now(),
		});

		const getByIdSpy = vi.spyOn(quizzesApi, 'getById').mockRejectedValue(
			new ApiError({ title: 'Not Found', message: 'Archived', status: 404, isNetworkError: false }),
		);
		vi.spyOn(quizzesApi, 'getSubmissionStatus').mockResolvedValue({
			status: 'NotFound',
			resultId: null,
		});
		const submitSpy = vi.spyOn(quizzesApi, 'submitResult').mockRejectedValue(
			new ApiError({ title: 'Bad Request', message: 'Archived', status: 400, isNetworkError: false }),
		);

		renderTakeQuiz();

		expect(await screen.findByRole('alert')).toHaveTextContent(TAKE_QUIZ_MESSAGES.verifySubmission);
		expect(screen.queryByText(TAKE_QUIZ_MESSAGES.loadErrorTitle)).not.toBeInTheDocument();
		expect(getByIdSpy).not.toHaveBeenCalled();

		// Even a deterministic error on resend must keep the pending key until server confirms Aborted/Committed.
		await userEvent.setup().click(screen.getByRole('button', { name: TAKE_QUIZ_MESSAGES.retrySubmission }));
		await waitFor(() => expect(submitSpy).toHaveBeenCalledTimes(1));
		expect(submitSpy.mock.calls[0][0]).toEqual(expect.objectContaining({
			clientSubmissionId: key,
			publishedId: 55,
			timeTaken: 33,
		}));
		expect(loadPendingSubmission(42, scopeKey)?.clientSubmissionId).toBe(key);

		clearPendingSubmission(42, scopeKey);
	});
});
