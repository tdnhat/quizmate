import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { analyticsApi } from '../api/analytics.api';
import { M } from '../configurations/messages.const';
import { PracticeForm } from './practice.container';

describe('PracticeForm', () => {
	beforeEach(() => {
		vi.restoreAllMocks();
	});

	it('shows loading spinner, aria-busy, and processing label while generating practice', async () => {
		let resolvePractice!: (value: {
			quizId: number;
			publishedId: number;
			questionCount: number;
			fromMistakesCount: number;
			fromQuestionBankCount: number;
			focusTopicIds: number[];
		}) => void;

		vi.spyOn(analyticsApi, 'practice').mockImplementation(
			() => new Promise((resolve) => { resolvePractice = resolve; }),
		);

		const user = userEvent.setup();
		render(
			<QueryClientProvider client={new QueryClient({ defaultOptions: { mutations: { retry: false } } })}>
				<MemoryRouter>
					<PracticeForm subjectId={2} />
				</MemoryRouter>
			</QueryClientProvider>,
		);

		await user.click(screen.getByRole('button', { name: M.generate }));

		await waitFor(() => {
			const btn = screen.getByRole('button', { name: M.generating });
			expect(btn).toBeDisabled();
			expect(btn).toHaveAttribute('aria-busy', 'true');
		});

		resolvePractice({
			quizId: 50,
			publishedId: 51,
			questionCount: 1,
			fromMistakesCount: 1,
			fromQuestionBankCount: 0,
			focusTopicIds: [],
		});

		await waitFor(() => {
			expect(screen.getByRole('link', { name: M.start })).toBeInTheDocument();
		});
	});
});
