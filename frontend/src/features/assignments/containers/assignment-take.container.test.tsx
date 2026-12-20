import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
	buildSubmissionScopeKey,
	clearPendingSubmission,
	loadPendingSubmission,
	quizzesApi,
	savePendingSubmission,
	TAKE_QUIZ_MESSAGES,
} from '@/features/quizzes';
import { ASSIGNMENT_MESSAGES } from '../configurations/messages.const';
import type { Assignment } from '../models/response/assignment.response';
import { assignmentsApi } from '../api/assignments.api';
import AssignmentTakeContainer from './assignment-take.container';

vi.mock('@/shared/auth/use-session', () => ({
	useSession: () => ({
		user: { id: 42, displayName: 'Student', role: 'Student', roles: ['Student'] },
		isLoading: false,
	}),
}));

function renderAssignmentTake(assignmentId = 7) {
	const queryClient = new QueryClient({
		defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
	});
	return render(
		<QueryClientProvider client={queryClient}>
			<MemoryRouter initialEntries={[`/assignments/${assignmentId}/take`]}>
				<Routes>
					<Route path="/assignments/:assignmentId/take" element={<AssignmentTakeContainer />} />
					<Route
						path="/quizzes/:quizId/results/:resultId"
						element={<p>Result page loaded</p>}
					/>
				</Routes>
			</MemoryRouter>
		</QueryClientProvider>,
	);
}

describe('AssignmentTakeContainer pending recovery before gating', () => {
	beforeEach(() => {
		vi.restoreAllMocks();
		window.sessionStorage.clear();
	});

	it('recovers committed maxAttempts=1 submission on F5 without hitting LoadError or api.take', async () => {
		const scopeKey = buildSubmissionScopeKey({ quizId: 0, assignmentId: 7 });
		const pendingKey = '22222222-3333-4444-8555-666666666666';
		savePendingSubmission({
			userId: 42,
			scopeKey,
			clientSubmissionId: pendingKey,
			payload: {
				quizId: 10,
				publishedId: 55,
				assignmentId: 7,
				expectedAttemptCount: 0,
				timeTaken: 20,
				clientSubmissionId: pendingKey,
				resultAnswers: [{ questionId: 100, answerId: 1001 }],
			},
			submittedAt: Date.now(),
		});

		const detailSpy = vi.spyOn(assignmentsApi, 'detail');
		const takeSpy = vi.spyOn(assignmentsApi, 'take');
		const statusSpy = vi.spyOn(quizzesApi, 'getSubmissionStatus').mockResolvedValue({
			status: 'Committed',
			resultId: 123,
		});

		renderAssignmentTake(7);

		await waitFor(() => {
			expect(statusSpy).toHaveBeenCalledWith(pendingKey);
			expect(screen.getByText('Result page loaded')).toBeInTheDocument();
		});
		expect(detailSpy).not.toHaveBeenCalled();
		expect(takeSpy).not.toHaveBeenCalled();
		expect(loadPendingSubmission(42, scopeKey)).toBeNull();
	});

	it('stays in uncertain recovery UI on NotFound after F5 without calling api.take', async () => {
		const scopeKey = buildSubmissionScopeKey({ quizId: 0, assignmentId: 7 });
		const pendingKey = '33333333-4444-4555-8666-777777777777';
		savePendingSubmission({
			userId: 42,
			scopeKey,
			clientSubmissionId: pendingKey,
			payload: {
				quizId: 10,
				publishedId: 55,
				assignmentId: 7,
				expectedAttemptCount: 0,
				timeTaken: 20,
				clientSubmissionId: pendingKey,
				resultAnswers: [{ questionId: 100, answerId: 1001 }],
			},
			submittedAt: Date.now(),
		});

		const takeSpy = vi.spyOn(assignmentsApi, 'take');
		vi.spyOn(quizzesApi, 'getSubmissionStatus').mockResolvedValue({
			status: 'NotFound',
			resultId: null,
		});

		renderAssignmentTake(7);

		expect(await screen.findByRole('alert')).toHaveTextContent(TAKE_QUIZ_MESSAGES.verifySubmission);
		expect(screen.getByRole('button', { name: TAKE_QUIZ_MESSAGES.checkSubmission })).toBeInTheDocument();
		expect(screen.getByRole('button', { name: TAKE_QUIZ_MESSAGES.retrySubmission })).toBeInTheDocument();
		expect(screen.getByRole('button', { name: TAKE_QUIZ_MESSAGES.cancelPendingSubmission })).toBeInTheDocument();
		expect(takeSpy).not.toHaveBeenCalled();
		expect(loadPendingSubmission(42, scopeKey)?.clientSubmissionId).toBe(pendingKey);

		clearPendingSubmission(42, scopeKey);
	});

	it('blocks a released exam with a localized message before calling api.take', async () => {
		const releasedExam: Assignment = {
			id: 2,
			classroomId: 1,
			classroomName: 'Class 1',
			quizId: 10,
			publishedId: 55,
			quizTitle: 'Exam 1',
			createdById: 99,
			title: 'Midterm',
			instructions: null,
			targetType: 'WholeClass',
			targetGroupId: null,
			targetGroupName: null,
			targetStudentIds: [],
			mode: 'Exam',
			status: 'Published',
			startAt: '2026-12-01T00:00:00Z',
			dueAt: '2026-12-05T00:00:00Z',
			maxAttempts: 2,
			shuffleQuestions: false,
			shuffleAnswers: false,
			showCorrectAnswersAfterDue: true,
			myAttemptCount: 0,
			myLatestResultId: null,
			canManage: false,
			submissionCount: 0,
			createdAt: '2026-12-01T00:00:00Z',
		};
		vi.spyOn(assignmentsApi, 'detail').mockResolvedValue(releasedExam);
		const takeSpy = vi.spyOn(assignmentsApi, 'take');

		renderAssignmentTake(2);

		expect(await screen.findByText(ASSIGNMENT_MESSAGES.releasedBlocked)).toBeInTheDocument();
		expect(takeSpy).not.toHaveBeenCalled();
	});
});
