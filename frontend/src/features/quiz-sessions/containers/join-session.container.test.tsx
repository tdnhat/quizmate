import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import * as useSessionModule from '@/shared/auth/use-session';
import { quizSessionsApi } from '../api/quiz-sessions.api';
import { QUIZ_SESSIONS_MESSAGES } from '../configurations/messages.const';
import { JoinSessionContainer } from './join-session.container';

function renderJoin() {
	const queryClient = new QueryClient({
		defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
	});
	return render(
		<QueryClientProvider client={queryClient}>
			<MemoryRouter initialEntries={['/join/JOIN99']}>
				<Routes>
					<Route path="/join/:joinCode" element={<JoinSessionContainer />} />
					<Route
						path="/quizzes/participate/:sessionId"
						element={<div>Participate Screen</div>}
					/>
				</Routes>
			</MemoryRouter>
		</QueryClientProvider>,
	);
}

describe('JoinSessionContainer', () => {
	beforeEach(() => {
		sessionStorage.clear();
		vi.restoreAllMocks();
		vi.spyOn(useSessionModule, 'useSession').mockReturnValue({
			user: null,
			token: null,
			isAuthenticated: false,
			isLoading: false,
			setSession: vi.fn(),
			clearSession: vi.fn(),
		});
		vi.spyOn(quizSessionsApi, 'getByJoinCode').mockResolvedValue({
			id: 88,
			quizId: 12,
			quizTitle: 'Live Math Quiz',
			hostId: 1,
			hostName: 'Teacher',
			status: 'Waiting',
		});
	});

	it('creates a guest token, saves guest session, and navigates to participate', async () => {
		const user = userEvent.setup();
		const tokenSpy = vi.spyOn(quizSessionsApi, 'createGuestToken').mockResolvedValue({
			sessionId: 88,
			guestId: 'guest-guid-1',
			displayName: 'Bob',
			token: 'guest-jwt-88',
			expiresAt: new Date(Date.now() + 3600_000).toISOString(),
		});

		renderJoin();

		const input = await screen.findByLabelText(
			QUIZ_SESSIONS_MESSAGES.join.displayNameLabel,
		);
		await user.type(input, 'Bob');
		await user.click(
			screen.getByRole('button', { name: QUIZ_SESSIONS_MESSAGES.join.joinGuestButton }),
		);

		await waitFor(() => {
			expect(screen.getByText('Participate Screen')).toBeInTheDocument();
		});
		expect(tokenSpy).toHaveBeenCalledWith(88, { joinCode: 'JOIN99', displayName: 'Bob' });
		expect(sessionStorage.getItem('quizmate:guest-session:88')).toContain('guest-jwt-88');
	});

	it('disables guest join until a non-blank display name is entered', async () => {
		const user = userEvent.setup();
		renderJoin();

		const submitButton = await screen.findByRole('button', {
			name: QUIZ_SESSIONS_MESSAGES.join.joinGuestButton,
		});
		expect(submitButton).toHaveAttribute('aria-disabled', 'true');

		const input = screen.getByLabelText(QUIZ_SESSIONS_MESSAGES.join.displayNameLabel);
		await user.type(input, '   ');
		expect(submitButton).toHaveAttribute('aria-disabled', 'true');

		await user.type(input, 'Alice');
		expect(submitButton).not.toHaveAttribute('aria-disabled', 'true');
	});

	it('shows ended message and hides join form when session is completed', async () => {
		vi.spyOn(quizSessionsApi, 'getByJoinCode').mockResolvedValue({
			id: 88,
			quizId: 12,
			quizTitle: 'Live Math Quiz',
			hostId: 1,
			hostName: 'Teacher',
			status: 'Completed',
		});

		renderJoin();

		expect(
			await screen.findByText(QUIZ_SESSIONS_MESSAGES.join.sessionEndedMessage),
		).toBeInTheDocument();
		expect(
			screen.queryByRole('button', { name: QUIZ_SESSIONS_MESSAGES.join.joinGuestButton }),
		).not.toBeInTheDocument();
	});
});
