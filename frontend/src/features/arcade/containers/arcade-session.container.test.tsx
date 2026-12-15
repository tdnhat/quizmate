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
});
