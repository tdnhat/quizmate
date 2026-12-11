import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { quizzesApi } from '../api/quizzes.api';
import { TAKE_QUIZ_MESSAGES } from '../configurations/messages.const';
import type { TakeQuizResponse } from '../models/response/quiz.response';
import { TakeQuizContainer } from './take-quiz.container';

const SAMPLE_QUIZ: TakeQuizResponse = {
	id: 10,
	title: 'Basics of React',
	description: 'Test your React knowledge',
	createdAt: '2026-12-01T00:00:00Z',
	updatedAt: null,
	publishedAt: '2026-12-02T00:00:00Z',
	publishedId: 55,
	thumbnail: null,
	timeMinutes: 10,
	questionCount: 1,
	difficulty: 'Beginner',
	passingScore: 70,
	isPublic: true,
	status: 'Published',
	rating: 4.5,
	completions: 12,
	educationStage: 'UpperSecondary',
	curriculumId: null,
	gradeId: null,
	subjectId: 1,
	subjectName: 'Frontend',
	subjectSlug: 'frontend',
	primaryTopicId: null,
	primaryTopicName: null,
	owner: {
		id: 2,
		email: null,
		userName: 'alice',
		displayName: 'Alice',
		avatarUrl: '',
		phoneNumber: null,
		role: 'User',
		createdAt: '2026-12-01T00:00:00Z',
	},
	tags: ['react'],
	questions: [
		{
			id: 100,
			text: 'What hook manages local state?',
			questionType: 'SingleChoice',
			contentFormat: 'PlainText',
			points: 10,
			timeLimitSeconds: null,
			imageUrl: null,
			audioUrl: null,
			matchOptions: [],
			answers: [
				{ id: 1001, text: 'useState' },
				{ id: 1002, text: 'useMemo' },
			],
		},
	],
};

function renderTakeQuiz() {
	const queryClient = new QueryClient({
		defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
	});
	return render(
		<QueryClientProvider client={queryClient}>
			<MemoryRouter initialEntries={['/quizzes/10/take']}>
				<Routes>
					<Route path="/quizzes/:quizId/take" element={<TakeQuizContainer />} />
					<Route
						path="/quizzes/:quizId/results/:resultId"
						element={<div>Results Screen</div>}
					/>
				</Routes>
			</MemoryRouter>
		</QueryClientProvider>,
	);
}

describe('TakeQuizContainer', () => {
	beforeEach(() => {
		vi.restoreAllMocks();
		vi.spyOn(quizzesApi, 'getById').mockResolvedValue(SAMPLE_QUIZ);
	});

	it('selects an answer, confirms submission, sends publishedId, and navigates to results', async () => {
		const user = userEvent.setup();
		const submitSpy = vi.spyOn(quizzesApi, 'submitResult').mockResolvedValue(901);

		renderTakeQuiz();

		const answerBtn = await screen.findByRole('button', { name: 'useState' });
		await user.click(answerBtn);

		const submitButtons = screen.getAllByRole('button', {
			name: TAKE_QUIZ_MESSAGES.submitButton,
		});
		await user.click(submitButtons[0]);

		await user.click(
			await screen.findByRole('button', { name: TAKE_QUIZ_MESSAGES.confirmSubmit }),
		);

		await waitFor(() => {
			expect(screen.getByText('Results Screen')).toBeInTheDocument();
		});
		expect(submitSpy).toHaveBeenCalledWith(
			expect.objectContaining({
				quizId: 10,
				publishedId: 55,
				resultAnswers: [{ questionId: 100, answerId: 1001 }],
			}),
		);
	});
});
