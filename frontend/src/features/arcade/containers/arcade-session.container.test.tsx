import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ApiError } from '@/shared/api/api-error';
import { arcadeApi } from '../api/arcade.api';
import { ARCADE_MESSAGES as M } from '../configurations/messages.const';
import type { ArcadeItemResponse, ArcadeSessionResponse } from '../models/response/arcade.response';
import ArcadeSessionContainer from './arcade-session.container';

function turn(position: number, prompt: string): ArcadeItemResponse {
	return {
		position,
		isRetry: false,
		game: 'odd',
		prompt,
		slots: 1,
		steps: [],
		choices: [
			{ id: 1, text: 'Nine' },
			{ id: 0, text: 'Seven' },
		],
		feedback: null,
	};
}

function openSession(answeredFirst = false) {
	const run: ArcadeSessionResponse = {
		id: 4,
		topicId: 2,
		review: false,
		startedAt: '2026-12-14T10:00:00Z',
		finishedAt: null,
		items: [turn(0, 'Which number is not prime?'), turn(1, 'Which number is prime?')],
	};
	if (answeredFirst)
		run.items[0].feedback = {
			position: 0,
			answer: [0],
			correct: false,
			solution: [1],
			explanation: 'Nine is 3 × 3.',
		};
	vi.spyOn(window, 'scrollTo').mockImplementation(() => {});
	vi.spyOn(arcadeApi, 'session').mockImplementation(async () => structuredClone(run));
	vi.spyOn(arcadeApi, 'topic').mockResolvedValue({
		id: 2,
		name: 'Prime numbers',
		subject: 'Maths',
		grade: 'Grade 6',
		challengeCount: 8,
		reviewCount: 0,
		lastPlayedAt: null,
		activeSessionId: 4,
	});
	const check = vi.spyOn(arcadeApi, 'check').mockImplementation(async (_, request) => {
		const correct = request.answer[0] === (request.position === 0 ? 1 : 0);
		const feedback = {
			position: request.position,
			answer: request.answer,
			correct,
			solution: [request.position === 0 ? 1 : 0],
			explanation: 'Seven is prime. Nine is 3 × 3.',
		};
		run.items[request.position].feedback = feedback;
		return feedback;
	});
	const finish = vi.spyOn(arcadeApi, 'finish').mockResolvedValue(4);
	render(
		<QueryClientProvider client={new QueryClient()}>
			<MemoryRouter initialEntries={['/arcade/sessions/4']}>
				<Routes>
					<Route
						path="/arcade/sessions/:sessionId"
						element={<ArcadeSessionContainer />}
					/>
					<Route
						path="/arcade/sessions/:sessionId/summary"
						element={<p>Summary page</p>}
					/>
				</Routes>
			</MemoryRouter>
		</QueryClientProvider>,
	);
	return { check, finish };
}

describe('Arcade session', () => {
	afterEach(() => {
		vi.restoreAllMocks();
		sessionStorage.clear();
	});

	it('shows the feedback that was on screen before a reload', async () => {
		sessionStorage.setItem('quizmate.arcade.view.4', '0');
		openSession(true);
		expect(await screen.findByRole('heading', { name: M.incorrect })).toBeInTheDocument();
		expect(
			screen.getByRole('heading', { name: 'Which number is not prime?' }),
		).toBeInTheDocument();
	});

	it('resumes at the next challenge when no feedback was open', async () => {
		openSession(true);
		expect(
			await screen.findByRole('heading', { name: 'Which number is prime?' }),
		).toBeInTheDocument();
	});

	it('submits only once when Check is activated twice before the next render', async () => {
		const user = userEvent.setup();
		const { check } = openSession();
		await user.click(await screen.findByRole('button', { name: 'Nine' }));
		const button = screen.getByRole('button', { name: M.check });
		act(() => {
			button.click();
			button.click();
		});
		await screen.findByRole('heading', { name: M.correct });
		expect(check).toHaveBeenCalledTimes(1);
	});

	it('checks each turn, resends a lost answer once and finishes', async () => {
		const user = userEvent.setup();
		const { check, finish } = openSession();

		await screen.findByRole('heading', { name: 'Which number is not prime?' });
		expect(screen.getByText(new RegExp(M.board.gameNames.odd))).toBeInTheDocument();
		expect(screen.getByText(M.board.instructions.odd)).toBeInTheDocument();
		await user.click(await screen.findByRole('button', { name: 'Seven' }));
		await user.click(screen.getByRole('button', { name: M.check }));
		expect(await screen.findByRole('heading', { name: M.incorrect })).toBeInTheDocument();
		await user.click(screen.getByRole('button', { name: M.next }));

		await screen.findByRole('heading', { name: 'Which number is prime?' });
		check.mockRejectedValueOnce(
			new ApiError({ status: 0, title: 'Offline', message: 'Offline', isNetworkError: true }),
		);
		await user.click(await screen.findByRole('button', { name: 'Seven' }));
		await user.click(screen.getByRole('button', { name: M.check }));
		expect(await screen.findByText(M.checkFailed)).toBeInTheDocument();
		await user.click(screen.getByRole('button', { name: M.check }));
		expect(await screen.findByRole('heading', { name: M.correct })).toBeInTheDocument();
		const [, lost, resent] = check.mock.calls.map(([, request]) => request);
		expect(resent.requestId).toBe(lost.requestId);

		expect(screen.getByRole('button', { name: M.retry })).toBeInTheDocument();
		await user.click(screen.getByRole('button', { name: M.later }));
		expect(await screen.findByText('Summary page')).toBeInTheDocument();
		expect(finish).toHaveBeenCalledWith(4);
	});

	it('shows single-choice label and instruction for arithmetic prompt 16 + 3 = ? even when game is odd', async () => {
		const user = userEvent.setup();
		const run: ArcadeSessionResponse = {
			id: 9,
			topicId: 3,
			review: false,
			startedAt: '2026-12-14T10:00:00Z',
			finishedAt: null,
			items: [
				{
					position: 0,
					isRetry: false,
					game: 'odd',
					prompt: '16 + 3 = ?',
					slots: 1,
					steps: [],
					choices: [
						{ id: 0, text: '18' },
						{ id: 1, text: '19' },
						{ id: 2, text: '20' },
					],
					feedback: null,
				},
			],
		};
		vi.spyOn(window, 'scrollTo').mockImplementation(() => {});
		vi.spyOn(arcadeApi, 'session').mockResolvedValue(run);
		vi.spyOn(arcadeApi, 'topic').mockResolvedValue({
			id: 3,
			name: 'Phép cộng',
			subject: 'Toán',
			grade: 'Lớp 2',
			challengeCount: 8,
			reviewCount: 0,
			lastPlayedAt: null,
			activeSessionId: 9,
		});
		const check = vi.spyOn(arcadeApi, 'check').mockResolvedValue({
			position: 0,
			answer: [1],
			correct: true,
			solution: [1],
			explanation: '16 + 3 = 19.',
		});

		render(
			<QueryClientProvider client={new QueryClient()}>
				<MemoryRouter initialEntries={['/arcade/sessions/9']}>
					<Routes>
						<Route
							path="/arcade/sessions/:sessionId"
							element={<ArcadeSessionContainer />}
						/>
					</Routes>
				</MemoryRouter>
			</QueryClientProvider>,
		);

		await screen.findByRole('heading', { name: '16 + 3 = ?' });
		expect(screen.getByText(new RegExp(M.board.singleChoiceLabel))).toBeInTheDocument();
		expect(screen.getByText(M.board.singleChoiceInstruction)).toBeInTheDocument();
		expect(screen.queryByText(new RegExp(M.board.gameNames.odd))).not.toBeInTheDocument();
		expect(screen.queryByText(M.board.instructions.odd)).not.toBeInTheDocument();

		await user.click(screen.getByRole('button', { name: '19' }));
		await user.click(screen.getByRole('button', { name: M.check }));
		expect(await screen.findByRole('heading', { name: M.correct })).toBeInTheDocument();
		expect(check).toHaveBeenCalledTimes(1);
	});
});
