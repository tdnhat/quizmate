import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { APP_ROUTES as R } from '@/config/app-routes';
import { SidebarProvider } from '@/shared/ui/sidebar';
import { accountGroup, activeNavPath, buildNavGroups, NAV_MESSAGES } from './nav-groups';
import { NavigationRail } from './navigation-rail';

vi.mock('@/shared/auth/use-session', () => ({ useSession: () => ({ user: { role: 'Admin' } }) }));
describe('Main navigation', () => {
	it('limits guest navigation to public catalogue routes', () => {
		expect(buildNavGroups(null).flatMap((g) => g.items.map((item) => item.path))).toEqual([
			R.subjects,
			R.quizzes,
		]);
	});

	it.each([
		{ role: 'Student', personas: [], teach: false, family: true },
		{ role: 'Teacher', personas: [], teach: true, family: false },
		{ role: 'Parent', personas: [], teach: true, family: true },
		{ role: 'User', personas: ['Student', 'Teacher'], teach: true, family: true },
		{ role: 'User', personas: ['Parent', 'Student'], teach: true, family: true },
		{ role: 'Admin', personas: [], teach: true, family: true },
	])('places destinations once for $role with $personas', ({ role, personas, teach, family }) => {
		const groups = buildNavGroups({ role, personas });
		const paths = (key: string) =>
			groups.find((g) => g.key === key)?.items.map((i) => i.path) ?? [];
		expect(groups.some((g) => g.key === 'teach')).toBe(teach);
		const community = groups.flatMap((g) => paths(g.key));
		expect(community).toContain(R.classrooms);
		expect(community.includes(R.family)).toBe(family);
		expect(paths('create')).toEqual([
			R.quizCreate,
			...(role === 'Admin' || role === 'Teacher' || personas.includes('Teacher')
				? [R.questionBank]
				: []),
			R.library,
			...(role === 'Admin' ? [R.submissions, R.hostPicker] : []),
		]);
		expect(paths('admin')).toEqual(
			role === 'Admin' ? [R.adminQuizzes, R.adminResults, R.adminCurriculum] : [],
		);
		const items = [...groups, accountGroup].flatMap((group) => group.items);
		expect(new Set(items.map((item) => item.path)).size).toBe(items.length);
		expect(new Set(items.map((item) => item.icon)).size).toBe(items.length);
	});

	it('keeps links for secondary roles and matches home sections independently', () => {
		const groups = buildNavGroups({
			role: 'User',
			personas: ['Teacher', 'Parent'],
			defaultPersona: 'Parent',
		});
		expect(groups[0].items.map((i) => i.path)).toContain(R.family);
		expect(activeNavPath(groups, R.home + '#skills')).toBe(R.home + '#skills');
		expect(activeNavPath(groups, R.questionBank)).toBe(R.questionBank);
		expect(activeNavPath(groups, R.home + '#grading')).toBeUndefined();
	});
	it('shows Arcade to students only while its flag is on', () => {
		const learn = (role: string) =>
			buildNavGroups({ role })
				.find((g) => g.key === 'learn')!
				.items.map((i) => i.path);
		expect(learn('Student')).not.toContain(R.arcade);
		vi.stubEnv('VITE_ARCADE_PRACTICE', 'true');
		try {
			expect(learn('Student')).toContain(R.arcade);
			expect(learn('Teacher')).not.toContain(R.arcade);
			expect(activeNavPath(buildNavGroups({ role: 'Student' }), R.arcadeTopic(2))).toBe(
				R.arcade,
			);
		} finally {
			vi.unstubAllEnvs();
		}
	});

	it('matches the most specific complete path, including detail pages', () => {
		const groups = buildNavGroups({ role: 'Admin' });
		expect(activeNavPath(groups, R.quizCreate + '/')).toBe(R.quizCreate);
		expect(activeNavPath(groups, R.quizReview(7, 3))).toBe(R.quizzes);
		const fromAdmin = { studioSource: R.adminQuizzes };
		expect(activeNavPath(groups, R.quizEdit(7), fromAdmin)).toBe(R.adminQuizzes);
		expect(activeNavPath(groups, R.quizEdit(7))).toBe(R.library);
		expect(activeNavPath(buildNavGroups({ role: 'Teacher' }), R.quizEdit(7), fromAdmin)).toBe(
			R.library,
		);
		expect(activeNavPath(groups, R.adminResult(4))).toBe(R.adminResults);
		expect(activeNavPath(groups, R.classAssignments(3))).toBe(R.classrooms);
		expect(activeNavPath(groups, '/quizzes-old')).toBeUndefined();
	});

	it('keeps one current destination and accessible names after collapsing', async () => {
		const user = userEvent.setup();
		render(
			<MemoryRouter initialEntries={[R.quizCreate]}>
				<SidebarProvider>
					<NavigationRail />
				</SidebarProvider>
			</MemoryRouter>,
		);
		const nav = within(screen.getByRole('navigation', { name: 'Main' }));
		expect(nav.getByRole('link', { current: 'page' })).toHaveAccessibleName('Studio editor');
		await user.click(nav.getByRole('button', { name: NAV_MESSAGES.collapse }));
		expect(nav.getByRole('button', { name: NAV_MESSAGES.expand })).toHaveAttribute(
			'aria-expanded',
			'false',
		);
		expect(nav.getByRole('link', { name: 'Question bank' })).toHaveAttribute(
			'href',
			R.questionBank,
		);
		nav.getByRole('link', { name: 'Quizzes' }).focus();
		await user.keyboard('{Enter}');
		expect(nav.getByRole('link', { current: 'page' })).toHaveAccessibleName('Quizzes');
	});
});
