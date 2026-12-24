import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { quizzesApi } from '@/features/quizzes';
import { MessageContentType, WebSocketAction } from '@/shared/api/realtime/realtime-codes';
import { realtimeClient } from '@/shared/api/realtime/realtime-client';
import * as useSessionModule from '@/shared/auth/use-session';
import { quizSessionsApi } from '../api/quiz-sessions.api';
import { QUIZ_SESSIONS_MESSAGES } from '../configurations/messages.const';
import type {
	LiveQuestionResponse,
	QuizSessionDetailsResponse,
} from '../models/response/quiz-session.response';
import { HostSessionContainer } from './host-session.container';

const M = QUIZ_SESSIONS_MESSAGES.host;

function details(overrides: Partial<QuizSessionDetailsResponse> = {}): QuizSessionDetailsResponse {
	return {
		id: 7,
		quizId: 3,
		quizTitle: 'Fractions',
		hostId: 1,
		hostName: 'Teacher',
		joinCode: 'ABC123',
		status: 'Waiting',
		createdAt: '2026-12-15T08:00:00Z',
		startedAt: null,
		endedAt: null,
		currentQuestionIndex: -1,
		questionCount: 2,
		participants: [],
		...overrides,
	};
}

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
			{ id: 1, text: 'A' },
			{ id: 2, text: 'B' },
		],
		matchOptions: [],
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

function renderHost() {
	const queryClient = new QueryClient({
		defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
	});
	return render(
		<QueryClientProvider client={queryClient}>
			<MemoryRouter initialEntries={['/sessions/7/host']}>
				<Routes>
					<Route path="/sessions/:sessionId/host" element={<HostSessionContainer />} />
				</Routes>
			</MemoryRouter>
		</QueryClientProvider>,
	);
}

describe('HostSessionContainer', () => {
	beforeEach(() => {
		vi.restoreAllMocks();
		vi.spyOn(useSessionModule, 'useSession').mockReturnValue({
			user: null,
			token: 'host-token',
			isAuthenticated: true,
			isLoading: false,
			isSessionPaused: false,
			setSession: vi.fn(),
			clearSession: vi.fn(),
		});
		vi.spyOn(realtimeClient, 'connect').mockResolvedValue('connection-1');
		vi.spyOn(quizSessionsApi, 'subscribeHost').mockResolvedValue({ currentQuestion: null });
		// The draft can have more questions than the publication the session plays.
		vi.spyOn(quizzesApi, 'getById').mockResolvedValue({
			questions: [{}, {}, {}, {}, {}],
		} as unknown as Awaited<ReturnType<typeof quizzesApi.getById>>);
	});

	it('opens Start once someone joins, and Start opens the first question', async () => {
		const user = userEvent.setup();
		vi.spyOn(quizSessionsApi, 'getById').mockResolvedValue(details());
		const start = vi.spyOn(quizSessionsApi, 'start').mockResolvedValue();
		const advance = vi.spyOn(quizSessionsApi, 'advanceQuestion').mockResolvedValue();

		renderHost();

		expect((await screen.findAllByText('ABC 123')).length).toBeGreaterThanOrEqual(1);
		expect(screen.getByText(M.noParticipantsYet)).toBeInTheDocument();
		const startButton = screen.getByRole('button', { name: M.startSessionButton });
		expect(startButton).toBeDisabled();

		await waitFor(() => expect(quizSessionsApi.subscribeHost).toHaveBeenCalledWith(7));
		push(MessageContentType.QuizSessionParticipantJoined, {
			participantId: 11,
			userId: -1,
			username: 'Bob',
			score: 0,
			isActive: true,
			isGuest: true,
			joinedAt: '2026-12-15T08:01:00Z',
		});

		expect(screen.getByText('Bob')).toBeInTheDocument();
		expect(screen.getByText(M.participantsTitle(1))).toBeInTheDocument();
		await user.click(screen.getByRole('button', { name: M.startSessionButton }));

		await waitFor(() => expect(advance).toHaveBeenCalledWith(7));
		expect(start).toHaveBeenCalledWith(7);
		expect(start.mock.invocationCallOrder[0]).toBeLessThan(advance.mock.invocationCallOrder[0]);
		expect(quizzesApi.getById).not.toHaveBeenCalled();
	});

	it('tracks answers per question and confirms before finishing on the last question', async () => {
		const user = userEvent.setup();
		vi.spyOn(quizSessionsApi, 'getById').mockResolvedValue(
			details({
				status: 'Active',
				currentQuestionIndex: 0,
				participants: [
					{
						participantId: 11,
						userId: 5,
						username: 'Ann',
						score: 0,
						isGuest: false,
						joinedAt: '',
					},
					{
						participantId: 12,
						userId: -2,
						username: 'Bob',
						score: 0,
						isGuest: true,
						joinedAt: '',
					},
				],
			}),
		);
		vi.spyOn(quizSessionsApi, 'subscribeHost').mockResolvedValue({
			currentQuestion: question(0),
		});
		const advance = vi.spyOn(quizSessionsApi, 'advanceQuestion').mockResolvedValue();

		renderHost();

		expect(await screen.findByText('Question text 1')).toBeInTheDocument();
		expect(screen.getByText(M.questionProgress(0, 2))).toBeInTheDocument();
		expect(screen.getByText(M.answeredCount(0, 2))).toBeInTheDocument();

		push(MessageContentType.QuizSessionScoreUpdated, {
			participantId: 11,
			userId: 5,
			score: 15,
			lastPoints: 15,
			timeTaken: 3,
		});
		expect(await screen.findByText(M.answeredCount(1, 2))).toBeInTheDocument();
		expect(await screen.findByText(M.scoreLabel(15))).toBeInTheDocument();

		push(MessageContentType.QuizSessionQuestionStarted, question(1));
		expect(await screen.findByText('Question text 2')).toBeInTheDocument();
		expect(screen.getByText(M.answeredCount(0, 2))).toBeInTheDocument();

		await user.click(screen.getByRole('button', { name: M.finishSessionButton }));
		expect(screen.getByText(M.finishTitle)).toBeInTheDocument();
		expect(advance).not.toHaveBeenCalled();

		push(MessageContentType.QuizSessionCompleted, { sessionId: 7, participants: [] });
		expect(await screen.findByText(M.completedTitle)).toBeInTheDocument();
		expect(screen.getByRole('link', { name: M.viewReportButton })).toBeInTheDocument();
	});

	it('keeps participants visible when they disconnect after the session ends', async () => {
		vi.spyOn(quizSessionsApi, 'getById').mockResolvedValue(
			details({
				status: 'Active',
				currentQuestionIndex: 0,
				participants: [
					{
						participantId: 11,
						userId: -1,
						username: 'Guest UX',
						score: 14,
						isGuest: true,
						joinedAt: '',
					},
				],
			}),
		);
		vi.spyOn(quizSessionsApi, 'subscribeHost').mockResolvedValue({
			currentQuestion: question(0),
		});

		renderHost();
		expect(await screen.findByText('Guest UX')).toBeInTheDocument();

		push(MessageContentType.QuizSessionCompleted, { sessionId: 7, participants: [] });
		expect(await screen.findByText(M.completedTitle)).toBeInTheDocument();

		push(MessageContentType.QuizSessionParticipantLeft, { participantId: 11 });
		expect(screen.getByText('Guest UX')).toBeInTheDocument();
		expect(screen.getByText(M.participantsTitle(1))).toBeInTheDocument();
		expect(screen.queryByText(M.noParticipantsYet)).not.toBeInTheDocument();
	});

	it('ignores duplicate join, score and question-started pushes without resetting counts', async () => {
		vi.spyOn(quizSessionsApi, 'getById').mockResolvedValue(
			details({
				status: 'Active',
				currentQuestionIndex: 0,
				participants: [
					{
						participantId: 11,
						userId: 5,
						username: 'Ann',
						score: 0,
						isGuest: false,
						joinedAt: '',
					},
					{
						participantId: 12,
						userId: -2,
						username: 'Bob',
						score: 0,
						isGuest: true,
						joinedAt: '',
					},
				],
			}),
		);
		vi.spyOn(quizSessionsApi, 'subscribeHost').mockResolvedValue({
			currentQuestion: question(0),
		});

		renderHost();
		expect(await screen.findByText('Question text 1')).toBeInTheDocument();

		const joinAnn = {
			participantId: 11,
			userId: 5,
			username: 'Ann',
			score: 0,
			isActive: true,
			isGuest: false,
			joinedAt: '',
		};
		push(MessageContentType.QuizSessionParticipantJoined, joinAnn);
		push(MessageContentType.QuizSessionParticipantJoined, joinAnn);
		expect(screen.getByText(M.participantsTitle(2))).toBeInTheDocument();

		const scoreUpdate = {
			participantId: 11,
			userId: 5,
			score: 15,
			lastPoints: 15,
			timeTaken: 3,
		};
		push(MessageContentType.QuizSessionScoreUpdated, scoreUpdate);
		push(MessageContentType.QuizSessionScoreUpdated, scoreUpdate);
		expect(await screen.findByText(M.answeredCount(1, 2))).toBeInTheDocument();
		expect(screen.getByText(M.scoreLabel(15))).toBeInTheDocument();

		push(MessageContentType.QuizSessionQuestionStarted, question(0));
		expect(screen.getByText(M.answeredCount(1, 2))).toBeInTheDocument();
		expect(screen.getByText(M.participantsTitle(2))).toBeInTheDocument();
	});
});
