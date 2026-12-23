import * as viewport from '@/shared/hooks/use-media-query';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiError } from '@/shared/api/api-error';
import { MessageContentType, WebSocketAction } from '@/shared/api/realtime/realtime-codes';
import { realtimeClient } from '@/shared/api/realtime/realtime-client';
import * as useSessionModule from '@/shared/auth/use-session';
import { notify } from '@/shared/notify';
import { quizSessionsApi } from '../api/quiz-sessions.api';
import { QUIZ_SESSIONS_MESSAGES } from '../configurations/messages.const';
import type {
	QuizSessionDetailsResponse,
	CurrentQuestionSubmissionResponse,
	JoinQuizSessionResponse,
	LiveQuestionResponse,
} from '../models/response/quiz-session.response';
import { ParticipateSessionContainer } from './participate-session.container';

const M = QUIZ_SESSIONS_MESSAGES.participate;

function question(index: number): LiveQuestionResponse {
	return {
		questionIndex: index,
		questionId: 100 + index,
		text: `Question text ${index + 1}`,
		questionType: 'SingleChoice',
		contentFormat: 'PlainText',
		imageUrl: null,
		audioUrl: null,
		timeLimitSeconds: 30,
		answers: [
			{ id: 1, text: 'Alpha' },
			{ id: 2, text: 'Beta' },
		],
		matchOptions: [],
	};
}

function joinResponse(
	currentQuestion: LiveQuestionResponse | null,
	score = 0,
	currentQuestionSubmission: CurrentQuestionSubmissionResponse | null = null,
): JoinQuizSessionResponse {
	return {
		participant: {
			participantId: 11,
			userId: 5,
			username: 'Ann',
			score,
			isActive: true,
			isGuest: false,
			joinedAt: '2026-12-15T08:01:00Z',
		},
		currentQuestion,
		currentQuestionSubmission,
	};
}

function push(messageContentType: MessageContentType, message: unknown) {
	act(() => {
		realtimeClient.dispatchEnvelope({
			action: WebSocketAction.QuizSession,
			data: { senderId: null, messageContentType, message },
		});
	});
}

function renderParticipate() {
	const queryClient = new QueryClient({
		defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
	});
	return render(
		<QueryClientProvider client={queryClient}>
			<MemoryRouter
				initialEntries={[
					{ pathname: '/quizzes/participate/7', state: { joinCode: 'ABC123' } },
				]}
			>
				<Routes>
					<Route
						path="/quizzes/participate/:sessionId"
						element={<ParticipateSessionContainer />}
					/>
				</Routes>
			</MemoryRouter>
		</QueryClientProvider>,
	);
}

describe('ParticipateSessionContainer', () => {
	let reconnect: (() => void) | undefined;

	beforeEach(() => {
		vi.restoreAllMocks();
		window.sessionStorage.clear();
		reconnect = undefined;
		vi.spyOn(useSessionModule, 'useSession').mockReturnValue({
			user: null,
			token: 'user-token',
			isAuthenticated: true,
			isLoading: false,
			isSessionPaused: false,
			setSession: vi.fn(),
			clearSession: vi.fn(),
		});
		vi.spyOn(realtimeClient, 'connect').mockResolvedValue('connection-1');
		vi.spyOn(realtimeClient, 'onReconnected').mockImplementation((callback) => {
			reconnect = callback;
			return () => undefined;
		});
	});

	it('joins, answers the pushed question and shows the feedback and new score', async () => {
		const user = userEvent.setup();
		const join = vi.spyOn(quizSessionsApi, 'join').mockResolvedValue(joinResponse(null));
		const submit = vi.spyOn(quizSessionsApi, 'submitAnswer').mockResolvedValue({
			isCorrect: true,
			points: 18,
			basePoints: 10,
			timeBonus: 8,
			timeTaken: 2,
			newScore: 18,
		});

		renderParticipate();

		expect(await screen.findByText(M.waitingTitle)).toBeInTheDocument();
		expect(join).toHaveBeenCalledWith(7, { joinCode: 'ABC123' }, undefined);

		push(MessageContentType.QuizSessionStarted, { sessionId: 7, state: 'Active' });
		expect(screen.getByText(M.betweenQuestionsTitle)).toBeInTheDocument();

		push(MessageContentType.QuizSessionQuestionStarted, question(0));
		expect(await screen.findByText('Question text 1')).toBeInTheDocument();
		const submitButton = screen.getByRole('button', { name: M.submitAnswerButton });
		expect(submitButton).toBeDisabled();

		await user.click(screen.getByRole('button', { name: /Beta/ }));
		await user.click(screen.getByRole('button', { name: M.submitAnswerButton }));

		expect(await screen.findByText(M.correctFeedback(18))).toBeInTheDocument();
		expect(screen.getByText(M.yourScore(18))).toBeInTheDocument();
		expect(submit).toHaveBeenCalledWith(
			7,
			expect.objectContaining({ questionId: 100, answerId: 2 }),
			undefined,
		);
	});

	it('submits a single choice once on compact screens without an extra confirmation', async () => {
		vi.spyOn(viewport, 'useMediaQuery').mockImplementation(
			(query) => query === '(max-width: 63.999rem)',
		);
		const user = userEvent.setup();
		const player = joinResponse(question(0), 12).participant;
		vi.spyOn(quizSessionsApi, 'getById').mockResolvedValue({
			hostId: 123,
			questionCount: 15,
			participants: [
				player,
				{ ...player, participantId: 12, userId: 6, score: 16 },
				{ ...player, participantId: 13, userId: 123, score: 99 },
			],
		} as unknown as QuizSessionDetailsResponse);
		vi.spyOn(quizSessionsApi, 'join').mockResolvedValue(joinResponse(question(0), 12));
		const submit = vi.spyOn(quizSessionsApi, 'submitAnswer').mockResolvedValue({
			isCorrect: true,
			points: 18,
			basePoints: 10,
			timeBonus: 8,
			timeTaken: 2,
			newScore: 18,
		});
		renderParticipate();
		const option = await screen.findByRole('button', { name: /Beta/ });
		expect(screen.queryByRole('button', { name: M.submitAnswerButton })).toBeNull();
		expect(await screen.findByText(/#2/)).toBeInTheDocument();
		await user.dblClick(option);
		expect(await screen.findByText(/#1/)).toBeInTheDocument();
		expect(await screen.findByText(M.correctFeedback(18))).toBeInTheDocument();
		expect(submit).toHaveBeenCalledTimes(1);
		expect(submit).toHaveBeenCalledWith(
			7,
			expect.objectContaining({ questionId: 100, answerId: 2 }),
			undefined,
		);
	});

	it('shows the open question again after a reconnect re-join', async () => {
		const join = vi
			.spyOn(quizSessionsApi, 'join')
			.mockResolvedValueOnce(joinResponse(null))
			.mockResolvedValueOnce(joinResponse(question(1), 12));

		renderParticipate();
		expect(await screen.findByText(M.waitingTitle)).toBeInTheDocument();
		await waitFor(() => expect(reconnect).toBeDefined());

		// The question started while the connection was down, so its push never arrived.
		await act(async () => reconnect?.());

		expect(join).toHaveBeenCalledTimes(2);
		expect(await screen.findByText('Question text 2')).toBeInTheDocument();
		expect(screen.getByText(M.yourScore(12))).toBeInTheDocument();
	});

	const finalResults = {
		id: 7,
		sessionId: 7,
		quizId: 3,
		quizTitle: 'Fractions',
		status: 'Completed',
		startedAt: null,
		completedAt: null,
		totalParticipants: 1,
		participants: [
			{
				participantId: 11,
				userId: 5,
				username: 'Ann',
				score: 30,
				isActive: true,
				isGuest: false,
				rank: 1,
			},
		],
		topParticipants: [],
	};

	it('shows the final standings from the completed push without asking for them', async () => {
		vi.spyOn(quizSessionsApi, 'join').mockResolvedValue(joinResponse(null));
		const results = vi.spyOn(quizSessionsApi, 'getResults').mockResolvedValue(finalResults);

		renderParticipate();
		expect(await screen.findByText(M.waitingTitle)).toBeInTheDocument();

		push(MessageContentType.QuizSessionCompleted, {
			sessionId: 7,
			state: 'ShowingResults',
			quizTitle: 'Fractions',
			results: finalResults,
		});

		expect(await screen.findByText(M.endedTitle)).toBeInTheDocument();
		expect(screen.getByText('#1 Ann')).toBeInTheDocument();
		expect(results).not.toHaveBeenCalled();
	});

	it('loads the final standings when the end push carries none', async () => {
		vi.spyOn(quizSessionsApi, 'join').mockResolvedValue(joinResponse(null));
		const results = vi.spyOn(quizSessionsApi, 'getResults').mockResolvedValue(finalResults);

		renderParticipate();
		expect(await screen.findByText(M.waitingTitle)).toBeInTheDocument();

		push(MessageContentType.QuizSessionEnded, { sessionId: 7, state: 'Ended' });

		expect(await screen.findByText(M.endedTitle)).toBeInTheDocument();
		expect(await screen.findByText('#1 Ann')).toBeInTheDocument();
		expect(results).toHaveBeenCalledWith(7, undefined);
	});

	it('restores submitted feedback and hides submit when rejoining after answering', async () => {
		vi.spyOn(quizSessionsApi, 'join').mockResolvedValue(
			joinResponse(question(0), 14, { isCorrect: true, points: 14, timeTaken: 2 }),
		);

		renderParticipate();

		expect(await screen.findByText('Question text 1')).toBeInTheDocument();
		expect(screen.getByText(M.correctFeedback(14))).toBeInTheDocument();
		expect(screen.getByText(M.yourScore(14))).toBeInTheDocument();
		expect(
			screen.queryByRole('button', { name: M.submitAnswerButton }),
		).not.toBeInTheDocument();
	});

	it('restores an unsubmitted draft selection from sessionStorage across reload', async () => {
		const user = userEvent.setup();
		vi.spyOn(quizSessionsApi, 'join').mockResolvedValue(joinResponse(question(0)));

		const firstRender = renderParticipate();
		expect(await screen.findByText('Question text 1')).toBeInTheDocument();

		await user.click(screen.getByRole('button', { name: /Beta/ }));
		expect(screen.getByRole('button', { name: M.submitAnswerButton })).toBeEnabled();
		firstRender.unmount();

		renderParticipate();
		expect(await screen.findByText('Question text 1')).toBeInTheDocument();
		expect(screen.getByRole('button', { name: M.submitAnswerButton })).toBeEnabled();
	});

	it('localizes 409 already-answered error and locks submission', async () => {
		const user = userEvent.setup();
		const notifyError = vi.spyOn(notify, 'error').mockImplementation(() => '');
		vi.spyOn(quizSessionsApi, 'join').mockResolvedValue(joinResponse(question(0)));
		vi.spyOn(quizSessionsApi, 'submitAnswer').mockRejectedValue(
			new ApiError({
				status: 409,
				title: 'Conflict',
				detail: 'You have already answered this question',
				message: 'You have already answered this question',
			}),
		);

		renderParticipate();
		expect(await screen.findByText('Question text 1')).toBeInTheDocument();

		await user.click(screen.getByRole('button', { name: /Beta/ }));
		await user.click(screen.getByRole('button', { name: M.submitAnswerButton }));

		await waitFor(() => expect(notifyError).toHaveBeenCalledWith(M.alreadyAnswered));
		expect(screen.getByText(M.answerSubmitted)).toBeInTheDocument();
		expect(
			screen.queryByRole('button', { name: M.submitAnswerButton }),
		).not.toBeInTheDocument();
	});

	it('handles duplicate join, question, score and completed pushes without resetting state or duplicating toasts', async () => {
		const user = userEvent.setup();
		const notifyError = vi.spyOn(notify, 'error').mockImplementation(() => '');
		const notifySuccess = vi.spyOn(notify, 'success').mockImplementation(() => '');
		vi.spyOn(quizSessionsApi, 'join').mockResolvedValue(joinResponse(null));
		vi.spyOn(quizSessionsApi, 'submitAnswer').mockResolvedValue({
			isCorrect: true,
			points: 18,
			basePoints: 10,
			timeBonus: 8,
			timeTaken: 2,
			newScore: 18,
		});

		renderParticipate();
		expect(await screen.findByText(M.waitingTitle)).toBeInTheDocument();

		const bobJoin = {
			participantId: 12,
			userId: -2,
			username: 'Bob',
			score: 0,
			isActive: true,
			isGuest: true,
			joinedAt: '2026-12-15T08:02:00Z',
		};
		push(MessageContentType.QuizSessionParticipantJoined, bobJoin);
		push(MessageContentType.QuizSessionParticipantJoined, bobJoin);
		expect(screen.getByText(M.participantsCount(2))).toBeInTheDocument();

		push(MessageContentType.QuizSessionQuestionStarted, question(0));
		expect(await screen.findByText('Question text 1')).toBeInTheDocument();

		await user.click(screen.getByRole('button', { name: /Beta/ }));
		await user.click(screen.getByRole('button', { name: M.submitAnswerButton }));
		expect(await screen.findByText(M.correctFeedback(18))).toBeInTheDocument();

		push(MessageContentType.QuizSessionQuestionStarted, question(0));
		expect(screen.getByText(M.correctFeedback(18))).toBeInTheDocument();
		expect(
			screen.queryByRole('button', { name: M.submitAnswerButton }),
		).not.toBeInTheDocument();

		const scoreUpdate = {
			participantId: 11,
			userId: 5,
			score: 18,
			lastPoints: 18,
			timeTaken: 2,
		};
		push(MessageContentType.QuizSessionScoreUpdated, scoreUpdate);
		push(MessageContentType.QuizSessionScoreUpdated, scoreUpdate);
		expect(screen.getByText(M.participantsCount(2))).toBeInTheDocument();

		const completed = {
			sessionId: 7,
			state: 'ShowingResults',
			quizTitle: 'Fractions',
			results: finalResults,
		};
		push(MessageContentType.QuizSessionCompleted, completed);
		push(MessageContentType.QuizSessionCompleted, completed);
		expect(await screen.findByText(M.endedTitle)).toBeInTheDocument();
		expect(screen.getAllByText('#1 Ann')).toHaveLength(1);
		expect(notifyError).not.toHaveBeenCalled();
		expect(notifySuccess).not.toHaveBeenCalled();
	});
});
