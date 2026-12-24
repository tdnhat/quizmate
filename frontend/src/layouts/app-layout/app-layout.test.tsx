import { render, screen, within, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { APP_ROUTES as R } from '@/config/app-routes';
import { AppLayout } from './app-layout';
import { accountGroup, buildNavGroups, mobileDestinations } from './nav-groups';

const state = vi.hoisted(() => ({
	viewport: 'desktop',
	loading: false,
	paused: false,
	user: null as { role: string } | null,
}));
vi.mock('@/shared/auth/use-session', () => ({
	useSession: () => ({
		user: state.user,
		isLoading: state.loading,
		isSessionPaused: state.paused,
		isAuthenticated: !!state.user,
	}),
}));
vi.mock('@/shared/hooks/use-media-query', () => ({
	useIsMobile: () => state.viewport === 'mobile',
	useMediaQuery: () => state.viewport === 'tablet',
}));

function shell(viewport: string, role?: string, loading = false) {
	state.viewport = viewport;
	state.user = role ? { role } : null;
	state.loading = loading;
	state.paused = false;
	return (
		<MemoryRouter initialEntries={[R.quizzes]}>
			<AppLayout />
		</MemoryRouter>
	);
}

describe('App shell', () => {
	it('offers explicit room navigation and restores search focus on Escape', async () => {
		const user = userEvent.setup();
		render(shell('desktop', 'Student'));
		const search = screen.getByRole('searchbox');
		await user.type(search, 'ab1234');
		const room = screen.getByRole('link', { name: 'Join room' });
		expect(room).toHaveAttribute('href', R.joinSession('AB1234'));
		await user.keyboard('{ArrowUp}');
		expect(room).toHaveFocus();
		await user.keyboard('{Escape}');
		expect(search).toHaveFocus();
		expect(screen.queryByRole('link', { name: 'Join room' })).not.toBeInTheDocument();
		expect(screen.queryByText(/1.420 XP/)).not.toBeInTheDocument();
	});

	it('withholds guest navigation until the session resolves', () => {
		const { rerender } = render(shell('desktop', undefined, true));
		expect(screen.getByRole('status')).toHaveAttribute('aria-busy', 'true');
		expect(screen.queryByRole('link')).not.toBeInTheDocument();
		const offline = shell('desktop');
		state.paused = true;
		rerender(offline);
		expect(screen.queryByRole('link')).not.toBeInTheDocument();
		rerender(shell('desktop'));
		expect(screen.getByRole('link', { name: 'Log in' })).toHaveAttribute(
			'href',
			R.login + '?returnUrl=' + encodeURIComponent(R.quizzes),
		);
		expect(screen.getByRole('textbox', { name: 'Session join code' })).toHaveAttribute(
			'placeholder',
			'Join code',
		);
	});

	it.each([
		['Student', [R.home, R.quizzes, R.assignments, R.learning]],
		['Teacher', [R.home, R.classrooms, R.library, R.quizCreate]],
		['Parent', [R.home, R.family, R.home + '#progress', R.home + '#skills']],
		['Admin', [R.home, R.adminQuizzes, R.adminResults, R.library]],
	] as const)('partitions %s destinations without duplicates', (role, paths) => {
		const user = { role };
		const groups = [...buildNavGroups(user), accountGroup];
		const { primary, more } = mobileDestinations(user, groups);
		expect(primary.map((i) => i.path)).toEqual(paths);
		expect(more.every((g) => g.items.length > 0)).toBe(true);
		const all = [...primary, ...more.flatMap((g) => g.items)];
		expect(new Set(all.map((i) => i.path)).size).toBe(all.length);
		expect(all).toHaveLength(groups.flatMap((g) => g.items).length);
	});

	it('uses an assigned default persona and keeps admin links in More', () => {
		const user = { role: 'Admin', personas: ['Teacher', 'Parent'], defaultPersona: 'Parent' };
		const { primary, more } = mobileDestinations(user, buildNavGroups(user));
		expect(primary[1].path).toBe(R.family);
		expect(more.find((g) => g.key === 'admin')?.items).toHaveLength(3);
		const stale = { ...user, defaultPersona: 'Student' };
		expect(mobileDestinations(stale, buildNavGroups(stale)).primary[1].path).toBe(R.classrooms);
	});

	it('offers four primary links and a dismissible mobile drawer', async () => {
		const user = userEvent.setup();
		render(shell('mobile', 'Student'));
		const nav = within(screen.getByRole('navigation', { name: 'Primary' }));
		expect(nav.getAllByRole('link')).toHaveLength(4);
		expect(nav.getByRole('link', { current: 'page' })).toHaveAccessibleName('Quizzes');
		await user.click(nav.getByRole('button', { name: 'More' }));
		const drawer = within(await screen.findByRole('dialog'));
		expect(drawer.getByRole('link', { name: 'Settings' })).toHaveAttribute('href', R.settings);
		expect(drawer.queryByRole('link', { name: 'Quizzes' })).not.toBeInTheDocument();
		await user.keyboard('{Escape}');
		await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
	});

	it('expands a tablet rail temporarily without saving desktop state', async () => {
		const user = userEvent.setup();
		const before = localStorage.getItem('quizmate-sidebar-state');
		render(shell('tablet', 'Teacher'));
		await user.pointer({
			keys: '[TouchA]',
			target: screen.getByRole('button', { name: 'Expand sidebar' }),
		});
		const drawer = within(await screen.findByRole('dialog'));
		await user.click(drawer.getByRole('link', { name: 'Classrooms' }));
		await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
		expect(localStorage.getItem('quizmate-sidebar-state')).toBe(before);
	});
});
