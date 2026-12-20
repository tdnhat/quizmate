import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { APP_ROUTES } from '@/config/app-routes';
import { LANDING_MESSAGES as M } from '../configurations/messages.const';
import { LandingContainer } from './landing.container';

vi.mock('@/shared/auth/use-session', () => ({
	useSession: () => ({ isAuthenticated: false }),
}));

function Destination() {
	const { pathname, search } = useLocation();
	return <output>{pathname + search}</output>;
}

function renderLanding() {
	return render(
		<MemoryRouter initialEntries={[APP_ROUTES.landing]}>
			<Routes>
				<Route path={APP_ROUTES.landing} element={<LandingContainer />} />
				<Route path="*" element={<Destination />} />
			</Routes>
		</MemoryRouter>,
	);
}

describe('Landing page', () => {
	it('keeps the studio destination through registration and accepts a pasted code', async () => {
		const user = userEvent.setup();
		renderLanding();
		expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);
		for (const link of screen.getAllByRole('link', { name: M.createQuiz })) {
			expect(link).toHaveAttribute(
				'href',
				APP_ROUTES.register + '?returnUrl=' + encodeURIComponent(APP_ROUTES.quizCreate),
			);
		}
		await user.click(screen.getByRole('textbox'));
		await user.paste('abc 123');
		expect(await screen.findByText(APP_ROUTES.joinSession('ABC123'))).toBeInTheDocument();
	});

	it('lets a visitor retry the example and search the quiz catalog', async () => {
		const user = userEvent.setup();
		renderLanding();
		await user.click(screen.getByRole('button', { name: 'Venus' }));
		expect(screen.getByText(M.wrong)).toBeInTheDocument();
		await user.click(screen.getByRole('button', { name: 'Mars' }));
		expect(screen.getByText(M.correct)).toBeInTheDocument();
		expect(screen.getByRole('button', { name: 'Mars' })).toHaveAttribute(
			'aria-pressed',
			'true',
		);
		expect(screen.getByRole('button', { name: 'Venus' })).toHaveAttribute(
			'aria-pressed',
			'false',
		);
		expect(screen.queryByText(M.wrong)).not.toBeInTheDocument();
		await user.type(screen.getByRole('searchbox'), 'solar system');
		await user.click(screen.getByRole('button', { name: M.browse }));
		expect(
			await screen.findByText(APP_ROUTES.quizzesAll + '?search=solar+system'),
		).toBeInTheDocument();
	});
});
