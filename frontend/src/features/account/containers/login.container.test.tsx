import { httpClient } from '@/shared/api/http-client';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiError } from '@/shared/api/api-error';
import { accountApi } from '../api/account.api';
import { ACCOUNT_LOGIN_MESSAGES } from '../configurations/messages.const';
import { LoginContainer } from './login.container';

function renderLogin(initialEntry = '/login') {
	const queryClient = new QueryClient({
		defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
	});
	return render(
		<QueryClientProvider client={queryClient}>
			<MemoryRouter initialEntries={[initialEntry]}>
				<Routes>
					<Route path="/login" element={<LoginContainer />} />
					<Route path="/home" element={<div>Home Screen</div>} />
					<Route path="/library" element={<div>Library Screen</div>} />
				</Routes>
			</MemoryRouter>
		</QueryClientProvider>,
	);
}

describe('LoginContainer', () => {
	beforeEach(() => {
		localStorage.clear();
		vi.restoreAllMocks();
	});

	it('reveals the current password without losing the entered value or submitting', async () => {
		const user = userEvent.setup();
		renderLogin();
		const password = screen.getByLabelText(/^Password/i);
		expect(password).toHaveAttribute('autocomplete', 'current-password');
		await user.type(password, 'fixture-only');
		await user.click(screen.getByRole('button', { name: 'Show password' }));
		expect(password).toHaveAttribute('type', 'text');
		await user.click(screen.getByRole('button', { name: 'Hide password' }));
		expect(password).toHaveAttribute('type', 'password');
		expect(password).toHaveValue('fixture-only');
		expect(
			screen.queryByText(ACCOUNT_LOGIN_MESSAGES.validation.emailRequired),
		).not.toBeInTheDocument();
	});
	it('uses localized copy for invalid credentials instead of the server detail', async () => {
		const user = userEvent.setup();
		vi.spyOn(accountApi, 'login').mockRejectedValue(
			new ApiError({ status: 401, title: 'Unauthorized', message: 'Unauthorized', detail: 'Invalid credentials' }),
		);
		renderLogin();
		await user.type(screen.getByLabelText(/Email or username/i), 'learner');
		await user.type(screen.getByLabelText(/^Password/i), 'fixture-only');
		await user.click(screen.getByRole('button', { name: ACCOUNT_LOGIN_MESSAGES.submitButton }));
		expect(await screen.findByText(ACCOUNT_LOGIN_MESSAGES.invalidCredentials)).toBeInTheDocument();
		expect(screen.queryByText('Invalid credentials')).not.toBeInTheDocument();
	});

	it('shows validation errors when submitting empty form', async () => {
		const user = userEvent.setup();
		renderLogin();

		await user.click(screen.getByRole('button', { name: ACCOUNT_LOGIN_MESSAGES.submitButton }));

		expect(
			await screen.findByText(ACCOUNT_LOGIN_MESSAGES.validation.emailRequired),
		).toBeInTheDocument();
		expect(
			await screen.findByText(ACCOUNT_LOGIN_MESSAGES.validation.passwordRequired),
		).toBeInTheDocument();
	});

	it('accepts a managed child username and sends a trimmed identifier', async () => {
		const user = userEvent.setup();
		const login = vi.spyOn(accountApi, 'login').mockRejectedValue(new Error());
		renderLogin();
		await user.type(screen.getByLabelText(/Email or username/i), '  learner  ');
		await user.type(screen.getByLabelText(/^Password/i), 'fixture-only');
		await user.click(screen.getByRole('button', { name: ACCOUNT_LOGIN_MESSAGES.submitButton }));
		await waitFor(() =>
			expect(login).toHaveBeenCalledWith({ identifier: 'learner', password: 'fixture-only' }),
		);
	});

	it('shows 429 rate-limit message with Retry-After seconds', async () => {
		const user = userEvent.setup();
		vi.spyOn(accountApi, 'login').mockRejectedValue(
			new ApiError({
				status: 429,
				title: 'Too many requests',
				message: 'Too many attempts. Try again in 30 seconds.',
				retryAfter: 30,
			}),
		);

		renderLogin();

		await user.type(screen.getByLabelText(/Email/i), 'alice@example.com');
		await user.type(screen.getByLabelText(/^Password/i), 'Secret123!');
		await user.click(screen.getByRole('button', { name: ACCOUNT_LOGIN_MESSAGES.submitButton }));

		expect(await screen.findByText(ACCOUNT_LOGIN_MESSAGES.rateLimited(30))).toBeInTheDocument();
	});

	it('stores token and navigates to safe returnUrl on success', async () => {
		const user = userEvent.setup();
		const account = {
			id: 1,
			email: 'alice@example.com',
			userName: 'alice',
			displayName: 'Alice',
			avatarUrl: '',
			phoneNumber: null,
			role: 'User',
			createdAt: '2026-12-01T00:00:00Z',
			token: 'jwt-token-value',
		};
		vi.spyOn(accountApi, 'login').mockResolvedValue(account);
		vi.spyOn(httpClient, 'get').mockResolvedValue({ data: account });

		renderLogin('/login?returnUrl=%2Flibrary');

		await user.type(screen.getByLabelText(/Email/i), 'alice@example.com');
		await user.type(screen.getByLabelText(/^Password/i), 'Secret123!');
		await user.click(screen.getByRole('button', { name: ACCOUNT_LOGIN_MESSAGES.submitButton }));

		await waitFor(() => {
			expect(screen.getByText('Library Screen')).toBeInTheDocument();
		});
		expect(localStorage.getItem('token')).toBe('jwt-token-value');
	});
});
