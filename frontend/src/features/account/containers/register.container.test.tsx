import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiError } from '@/shared/api/api-error';
import { accountApi } from '../api/account.api';
import { ACCOUNT_REGISTER_MESSAGES } from '../configurations/messages.const';
import { RegisterContainer } from './register.container';

function renderRegister() {
	const queryClient = new QueryClient({
		defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
	});
	return render(
		<QueryClientProvider client={queryClient}>
			<MemoryRouter initialEntries={['/register']}>
				<Routes>
					<Route path="/register" element={<RegisterContainer />} />
					<Route path="/home" element={<div>Home Screen</div>} />
				</Routes>
			</MemoryRouter>
		</QueryClientProvider>,
	);
}

describe('RegisterContainer', () => {
	beforeEach(() => {
		localStorage.clear();
		vi.restoreAllMocks();
	});

	it('maps 409 DuplicateEmail conflict inline to the email field', async () => {
		const user = userEvent.setup();
		vi.spyOn(accountApi, 'register').mockRejectedValue(
			new ApiError({
				status: 409,
				title: 'Conflict',
				message: 'Email is already registered.',
				code: 'DuplicateEmail',
			}),
		);

		renderRegister();

		await user.type(screen.getByLabelText(/Username/i), 'alice');
		await user.type(screen.getByLabelText(/Email/i), 'alice@example.com');
		await user.type(screen.getByLabelText(/^Password/i), 'Secret123!');
		await user.type(screen.getByLabelText(/Confirm password/i), 'Secret123!');
		await user.click(
			screen.getByRole('button', { name: ACCOUNT_REGISTER_MESSAGES.submitButton }),
		);

		expect(await screen.findByText('Email is already registered.')).toBeInTheDocument();
	});
});
