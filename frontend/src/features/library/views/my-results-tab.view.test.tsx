import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import type { ResultSummaryResponse } from '@/features/quizzes';
import { LIBRARY_MESSAGES } from '../configurations/messages.const';
import { MyResultsTabView } from './my-results-tab.view';

function renderResult(answersRevealed: boolean) {
	const result = {
		id: 1,
		quizId: 2,
		quizTitle: 'Exam',
		answersRevealed,
		score: answersRevealed ? 8 : 0,
		maxScore: 10,
		passRate: answersRevealed ? 0.8 : 0,
		isPassed: answersRevealed,
		timeTaken: 20,
		attemptedAt: '2026-12-01T00:00:00Z',
	} as ResultSummaryResponse;
	render(
		<MemoryRouter>
			<MyResultsTabView
				results={[result]}
				isLoading={false}
				isError={false}
				onRetry={vi.fn()}
			/>
		</MemoryRouter>,
	);
}

describe('My Results', () => {
	it('hides the placeholder score and verdict before release', () => {
		renderResult(false);
		expect(screen.getByText(LIBRARY_MESSAGES.results.pendingBadge)).toBeInTheDocument();
		expect(screen.queryByText(LIBRARY_MESSAGES.results.failedBadge)).not.toBeInTheDocument();
		expect(screen.queryByText(/0%/)).not.toBeInTheDocument();
	});

	it('shows a released fractional pass rate as a percentage', () => {
		renderResult(true);
		expect(screen.getByText(/8 \/ 10 \(80%\)/)).toBeInTheDocument();
		expect(screen.getByText(LIBRARY_MESSAGES.results.passedBadge)).toBeInTheDocument();
	});
});
