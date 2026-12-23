import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { expect, it, vi } from 'vitest';
import { ApiError } from '@/shared/api/api-error';
import { quizSessionsApi } from '../api/quiz-sessions.api';
import { SessionReportContainer } from './session-report.container';

it('sends non-hosts to the access notice without retrying or requesting standings', async () => {
	const report = vi.spyOn(quizSessionsApi, 'getReport').mockRejectedValue(
		new ApiError({ status: 403, title: 'Forbidden', message: 'Forbidden' }),
	);
	const standings = vi.spyOn(quizSessionsApi, 'getResults').mockRejectedValue(new Error('Unexpected request'));
	const client = new QueryClient({ defaultOptions: { queries: { retryDelay: 0 } } });
	try {
		render(
			<QueryClientProvider client={client}>
				<MemoryRouter initialEntries={['/quiz-sessions/23/report']}>
					<Routes>
						<Route path="/quiz-sessions/:sessionId/report" element={<SessionReportContainer />} />
						<Route path="/forbidden" element={<p>Access denied</p>} />
					</Routes>
				</MemoryRouter>
			</QueryClientProvider>,
		);
		expect(await screen.findByText('Access denied')).toBeVisible();
		expect(report).toHaveBeenCalledTimes(1);
		expect(standings).not.toHaveBeenCalled();
	} finally {
		client.clear();
		report.mockRestore();
		standings.mockRestore();
	}
});
