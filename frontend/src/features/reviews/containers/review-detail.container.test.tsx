import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ApiError } from '@/shared/api/api-error';
import { reviewsApi } from '../api/reviews.api';
import { REVIEWS_MESSAGES as M } from '../configurations/messages.const';
import ReviewDetailContainer from './review-detail.container';
vi.mock('@/shared/auth/use-session', () => ({ useSession: () => ({ user: null }) }));
const review = {
	id: 3,
	quizId: 7,
	authorId: 4,
	authorAvatarUrl: '',
	authorDisplayName: 'Reader',
	rating: 4,
	comment: 'Interesting quiz',
	createdAt: '2026-12-13T00:00:00Z',
	updatedAt: null,
};
function openReview() {
	render(
		<QueryClientProvider client={new QueryClient()}>
			<MemoryRouter initialEntries={['/quizzes/7/reviews/3']}>
				<Routes>
					<Route
						path="/quizzes/:quizId/reviews/:reviewId"
						element={<ReviewDetailContainer />}
					/>
				</Routes>
			</MemoryRouter>
		</QueryClientProvider>,
	);
}
describe('review links', () => {
	afterEach(() => {
		vi.restoreAllMocks();
	});
	it('loads the requested review without a preceding list request', async () => {
		const call = vi.spyOn(reviewsApi, 'byId').mockResolvedValue(review);
		openReview();
		expect(await screen.findByText(review.comment)).toBeInTheDocument();
		expect(call).toHaveBeenCalledWith(7, 3, expect.anything());
	});
	it('does not render a review from another quiz', async () => {
		vi.spyOn(reviewsApi, 'byId').mockResolvedValue({ ...review, quizId: 8 });
		openReview();
		expect(await screen.findByText(M.missing)).toBeInTheDocument();
		expect(screen.queryByText(review.comment)).not.toBeInTheDocument();
	});
	it('offers a way back when the review has been deleted', async () => {
		vi.spyOn(reviewsApi, 'byId').mockRejectedValue(
			new ApiError({ status: 404, title: 'Missing', message: 'Missing' }),
		);
		openReview();
		expect(await screen.findByText(M.missing)).toBeInTheDocument();
		expect(screen.getByRole('link', { name: M.back })).toHaveAttribute('href', '/quizzes/7');
	});
});
