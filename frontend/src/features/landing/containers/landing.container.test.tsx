import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { APP_ROUTES } from '@/config/app-routes';
import { LANDING_MESSAGES as M } from '../configurations/messages.const';
import { LandingContainer } from './landing.container';

vi.mock('@/shared/auth/use-session', () => ({
	useSession: () => ({ isAuthenticated: false }),
}));

vi.mock('@/features/curriculum', () => ({ useSubjects: () => ({ data: { items: [] } }) }));
vi.mock('@/features/quizzes', () => ({
	quizzesApi: { list: async () => ({ items: [] }) },
	quizzesKeys: { list: () => ['landing'] },
}));
function Destination() {
	const { pathname, search } = useLocation();
	return <output>{pathname + search}</output>;
}

function renderLanding() {
	return render(
		<QueryClientProvider client={new QueryClient()}>
			<MemoryRouter initialEntries={[APP_ROUTES.landing]}>
				<Routes>
					<Route path={APP_ROUTES.landing} element={<LandingContainer />} />
					<Route path="*" element={<Destination />} />
				</Routes>
			</MemoryRouter>
		</QueryClientProvider>,
	);
}

describe('Landing page', () => {
	it('keeps the studio destination through registration and accepts a pasted code', async () => {
		const user = userEvent.setup();
		renderLanding();
		await user.click(screen.getByText(M.joinTitle));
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
		const sample = within(
			screen.getAllByRole('group').find((group) => group.tagName === 'FIELDSET')!,
		);
		await user.click(sample.getByRole('button', { name: M.previewOptions[1] }));
		expect(sample.getByText(M.wrong)).toBeInTheDocument();
		await user.click(sample.getByRole('button', { name: M.previewOptions[0] }));
		expect(sample.getByText(M.correct)).toBeInTheDocument();
		expect(sample.getByRole('button', { name: M.previewOptions[0] })).toHaveAttribute(
			'aria-pressed',
			'true',
		);
		expect(sample.getByRole('button', { name: M.previewOptions[1] })).toHaveAttribute(
			'aria-pressed',
			'false',
		);
		expect(sample.queryByText(M.wrong)).not.toBeInTheDocument();
		await user.click(screen.getByText(M.search, { selector: 'summary' }));
		await user.type(screen.getByRole('searchbox'), 'solar system');
		await user.click(screen.getByRole('button', { name: M.browse }));
		expect(
			await screen.findByText(APP_ROUTES.quizzesAll + '?search=solar+system'),
		).toBeInTheDocument();
	});
});
