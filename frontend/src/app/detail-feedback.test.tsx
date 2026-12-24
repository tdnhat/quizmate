import { Suspense } from 'react';
import { QueryClientProvider } from '@tanstack/react-query';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { APP_ROUTES } from '@/config/app-routes';
import { quizzesApi } from '@/features/quizzes';
import { QuizDetailPage } from '@/features/quizzes/lazy';
import { ForbiddenPage } from '@/layouts/pages/forbidden.page';
import { NotFoundPage } from '@/layouts/pages/not-found.page';
import { ApiError } from '@/shared/api/api-error';
import { notify } from '@/shared/notify';
import { UI_MESSAGES as M } from '@/shared/ui/ui-messages.const';
import { createQueryClient } from './query-client';

vi.mock('@/shared/auth/use-session', () => ({
	useSession: () => ({ user: null, isAuthenticated: false }),
}));
vi.mock('@/shared/notify', () => ({ notify: { error: vi.fn() } }));

describe('Detail and system feedback', () => {
	afterEach(() => {
		vi.restoreAllMocks();
		vi.clearAllMocks();
	});

	it('offers a single exit after a missing quiz without a second request or toast', async () => {
		const request = vi
			.spyOn(quizzesApi, 'getById')
			.mockRejectedValue(new ApiError({ status: 404, title: 'Missing', message: 'Missing' }));
		render(
			<QueryClientProvider client={createQueryClient()}>
				<MemoryRouter initialEntries={['/quizzes/7']}>
					<Suspense fallback={null}>
						<Routes>
							<Route path="/quizzes/:quizId" element={<QuizDetailPage />} />
						</Routes>
					</Suspense>
				</MemoryRouter>
			</QueryClientProvider>,
		);
		// The lazy page can take over a second to load while the whole suite runs in parallel.
		expect(
			await screen.findByRole('link', { name: 'Browse quizzes' }, { timeout: 5000 }),
		).toHaveAttribute('href', APP_ROUTES.quizzesAll);
		expect(screen.getByRole('heading', { level: 1 })).toHaveFocus();
		expect(screen.queryByRole('button', { name: M.common.retry })).not.toBeInTheDocument();
		expect(request).toHaveBeenCalledTimes(1);
		expect(notify.error).not.toHaveBeenCalled();
	});

	it.each([ForbiddenPage, NotFoundPage])(
		'focuses the system heading and offers guest navigation',
		async (Page) => {
			const user = userEvent.setup();
			render(
				<MemoryRouter initialEntries={['/previous', '/error']}>
					<Routes>
						<Route path="/previous" element={<p>Previous page</p>} />
						<Route path="/error" element={<Page />} />
					</Routes>
				</MemoryRouter>,
			);
			expect(screen.getByRole('heading', { level: 1 })).toHaveFocus();
			expect(screen.getByRole('link', { name: M.common.goHome })).toHaveAttribute(
				'href',
				APP_ROUTES.landing,
			);
			if (Page === NotFoundPage) {
				expect(screen.getByRole('link', { name: 'Explore quizzes' })).toHaveAttribute(
					'href',
					APP_ROUTES.quizzes,
				);
				return;
			}
			await user.click(screen.getByRole('button', { name: M.common.goBack }));
			expect(await screen.findByText('Previous page')).toBeInTheDocument();
		},
	);
});
