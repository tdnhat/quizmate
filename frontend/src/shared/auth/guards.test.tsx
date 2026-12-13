import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { RequireAuth } from './require-auth';
import { RequireGuest } from './require-guest';
import { RequireRole } from './require-role';
import * as useSessionModule from './use-session';

function renderWithRouter(initialEntry: string, ui: React.ReactNode) {
	const queryClient = new QueryClient();
	return render(
		<QueryClientProvider client={queryClient}>
			<MemoryRouter initialEntries={[initialEntry]}>{ui}</MemoryRouter>
		</QueryClientProvider>,
	);
}

describe('auth route guards', () => {
	beforeEach(() => {
		vi.restoreAllMocks();
	});

	it('RequireAuth redirects unauthenticated users to /login with returnUrl', () => {
		vi.spyOn(useSessionModule, 'useSession').mockReturnValue({
			user: null,
			token: null,
			isAuthenticated: false,
			isLoading: false,
			isSessionPaused: false,
			setSession: vi.fn(),
			clearSession: vi.fn(),
		});

		renderWithRouter(
			'/library?tab=saved',
			<Routes>
				<Route element={<RequireAuth />}>
					<Route path="/library" element={<div>Library</div>} />
				</Route>
				<Route path="/login" element={<div>Login Page</div>} />
			</Routes>,
		);

		expect(screen.getByText('Login Page')).toBeInTheDocument();
	});

	it.each([
		['/login', 'Home Page'],
		['/login?returnUrl=%2Fsettings', 'Settings Page'],
		['/login?returnUrl=%2F%2Fexample.com', 'Home Page'],
		['/login?returnUrl=%2Flogin', 'Home Page'],
	])('RequireGuest resolves %s for authenticated users', (entry, expected) => {
		vi.spyOn(useSessionModule, 'useSession').mockReturnValue({
			user: {
				id: 1,
				email: 'a@b.com',
				userName: 'alice',
				displayName: 'Alice',
				avatarUrl: '',
				phoneNumber: null,
				role: 'User',
				createdAt: '2026-01-01T00:00:00Z',
			},
			token: 'jwt',
			isAuthenticated: true,
			isLoading: false,
			isSessionPaused: false,
			setSession: vi.fn(),
			clearSession: vi.fn(),
		});

		renderWithRouter(
			entry,
			<Routes>
				<Route element={<RequireGuest />}>
					<Route path="/login" element={<div>Login Page</div>} />
				</Route>
				<Route path="/settings" element={<div>Settings Page</div>} />
				<Route path="/home" element={<div>Home Page</div>} />
			</Routes>,
		);

		expect(screen.getByText(expected)).toBeInTheDocument();
	});

	it('RequireRole redirects non-admin users to /forbidden', () => {
		vi.spyOn(useSessionModule, 'useSession').mockReturnValue({
			user: {
				id: 1,
				email: 'a@b.com',
				userName: 'alice',
				displayName: 'Alice',
				avatarUrl: '',
				phoneNumber: null,
				role: 'User',
				createdAt: '2026-01-01T00:00:00Z',
			},
			token: 'jwt',
			isAuthenticated: true,
			isLoading: false,
			isSessionPaused: false,
			setSession: vi.fn(),
			clearSession: vi.fn(),
		});

		renderWithRouter(
			'/admin/curriculum',
			<Routes>
				<Route element={<RequireRole role="Admin" />}>
					<Route path="/admin/curriculum" element={<div>Admin Curriculum</div>} />
				</Route>
				<Route path="/forbidden" element={<div>Forbidden Page</div>} />
			</Routes>,
		);

		expect(screen.getByText('Forbidden Page')).toBeInTheDocument();
	});
});
