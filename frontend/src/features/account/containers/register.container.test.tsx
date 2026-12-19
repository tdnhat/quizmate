import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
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

	it('names each password toggle and reveals only its own field', async () => {
		const user = userEvent.setup();
		renderRegister();
		const toggle = screen.getByRole('button', { name: 'Show password confirmation' });
		await user.hover(toggle);
		expect(await screen.findByRole('tooltip')).toHaveTextContent('Show password confirmation');
		await user.click(toggle);
		expect(toggle).toHaveAccessibleName('Hide password confirmation');
		expect(screen.getByLabelText(/^Confirm password/i)).toHaveAttribute('type', 'text');
		expect(screen.getByLabelText(/^Password/i)).toHaveAttribute('type', 'password');
		await user.keyboard('{Enter}');
		expect(toggle).toHaveAccessibleName('Show password confirmation');
	});

	it('explains each persona and the password policy before submission', () => {
		renderRegister();
		for (const [name, hint] of Object.entries(ACCOUNT_REGISTER_MESSAGES.roleDescriptions)) {
			expect(screen.getByRole('checkbox', { name })).toHaveAccessibleDescription(hint);
		}
		const password = screen.getByLabelText(/^Password/i);
		expect(password).toHaveAttribute('autocomplete', 'new-password');
		expect(password).toHaveAccessibleDescription(/8 characters/);
	});
	it('sends numeric roles and resets the default when a selected role is removed', async () => {
		const user = userEvent.setup();
		const register = vi.spyOn(accountApi, 'register').mockRejectedValue(new Error());
		renderRegister();
		await user.type(screen.getByLabelText(/Username/i), 'alice');
		await user.type(screen.getByLabelText(/Email/i), 'alice@example.com');
		await user.type(screen.getByLabelText(/^Password/i), 'fixture-only');
		await user.type(screen.getByLabelText(/Confirm password/i), 'fixture-only');
		await user.click(screen.getByRole('checkbox', { name: 'Teacher' }));
		await user.click(screen.getByRole('combobox', { name: /Default role/i }));
		await user.click(await screen.findByRole('option', { name: 'Teacher' }));
		await user.click(screen.getByRole('checkbox', { name: 'Teacher' }));
		await user.click(screen.getByRole('checkbox', { name: 'Parent' }));
		expect(screen.getByRole('combobox', { name: /Default role/i })).toHaveTextContent(
			'Student',
		);
		await user.click(
			screen.getByRole('button', { name: ACCOUNT_REGISTER_MESSAGES.submitButton }),
		);
		await waitFor(() => expect(register).toHaveBeenCalled());
		expect(register).toHaveBeenCalledWith(
			expect.objectContaining({ personas: [0, 2], defaultPersona: 0 }),
		);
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
