import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiError } from '@/shared/api/api-error';
import { quizzesApi } from '../api/quizzes.api';
import type { TakeQuizResponse } from '../models/response/quiz.response';
import {
	buildSubmissionScopeKey,
	loadPendingSubmission,
	savePendingSubmission,
} from '../utils/pending-submission.utility';
import { useSubmitAttempt } from './use-submit-attempt';

const QUIZ: TakeQuizResponse = {
	id: 10,
	title: 'Math',
	description: null,
	createdAt: '2026-12-01T00:00:00Z',
	updatedAt: null,
	publishedAt: '2026-12-01T00:00:00Z',
	publishedId: 55,
	thumbnail: null,
	timeMinutes: null,
	questionCount: 1,
	difficulty: 'Beginner',
	passingScore: 70,
	isPublic: true,
	status: 'Published',
	rating: 0,
	completions: 0,
	educationStage: 'Primary',
	curriculumId: 1,
	gradeId: 2,
	subjectId: 1,
	subjectName: 'Math',
	subjectSlug: 'math',
	primaryTopicId: null,
	primaryTopicName: null,
	owner: {
		id: 2,
		email: null,
		userName: 'teacher',
		displayName: 'Teacher',
		avatarUrl: '',
		phoneNumber: null,
		role: 'Teacher',
		createdAt: '2026-12-01T00:00:00Z',
	},
	tags: [],
	questions: [],
};

function createWrapper() {
	let currentPath = '';
	const queryClient = new QueryClient({
		defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
	});
	function PathSpy() {
		currentPath = useLocation().pathname;
		return null;
	}
	const wrapper = ({ children }: { children: React.ReactNode }) => (
		<QueryClientProvider client={queryClient}>
			<MemoryRouter initialEntries={['/quizzes/10/take']}>
				<Routes>
					<Route path="/quizzes/:quizId/take" element={<>{children}<PathSpy /></>} />
					<Route path="/quizzes/:quizId/results/:resultId" element={<PathSpy />} />
				</Routes>
			</MemoryRouter>
		</QueryClientProvider>
	);
	return { wrapper, getPath: () => currentPath };
}

describe('useSubmitAttempt idempotency & reload recovery', () => {
	beforeEach(() => {
		vi.restoreAllMocks();
		window.sessionStorage.clear();
	});

	it('keeps same clientSubmissionId and frozen timeTaken when retrying after timeout', async () => {
		const submitSpy = vi
			.spyOn(quizzesApi, 'submitResult')
			.mockRejectedValueOnce(
				new ApiError({
					title: 'Timeout',
					message: 'Timeout',
					status: 408,
					isNetworkError: false,
				}),
			)
			.mockResolvedValueOnce(77);
		vi.spyOn(quizzesApi, 'getSubmissionStatus').mockResolvedValue({
			status: 'NotFound',
			resultId: null,
		});

		const { wrapper, getPath } = createWrapper();
		const { result } = renderHook(
			() => useSubmitAttempt({ quiz: QUIZ, userId: 42, closeConfirm: () => {} }),
			{ wrapper },
		);

		await act(async () => {
			await result.current.submit(25, [{ questionId: 100, answerId: 1001 }]);
		});

		// NotFound must stay uncertain (never assume failure or mint a new key).
		expect(result.current.uncertain).toBe(true);
		expect(result.current.hasFrozenPayload).toBe(true);

		const firstPayload = submitSpy.mock.calls[0][0];
		expect(firstPayload.clientSubmissionId).toBeTruthy();
		expect(firstPayload.timeTaken).toBe(25);

		await act(async () => {
			await result.current.resendSubmission();
		});

		const secondPayload = submitSpy.mock.calls[1][0];
		expect(secondPayload.clientSubmissionId).toBe(firstPayload.clientSubmissionId);
		expect(secondPayload.timeTaken).toBe(25);
		expect(getPath()).toBe('/quizzes/10/results/77');

		const scopeKey = buildSubmissionScopeKey({ quizId: 10, publishedId: 55 });
		expect(loadPendingSubmission(42, scopeKey)).toBeNull();
	});

	it('restores pending submission after reload and navigates when server confirms Committed', async () => {
		const scopeKey = buildSubmissionScopeKey({ quizId: 10, publishedId: 55 });
		const pendingKey = '11111111-2222-4333-8444-555555555555';
		savePendingSubmission({
			userId: 42,
			scopeKey,
			clientSubmissionId: pendingKey,
			payload: {
				quizId: 10,
				publishedId: 55,
				timeTaken: 18,
				clientSubmissionId: pendingKey,
				resultAnswers: [{ questionId: 100, answerId: 1001 }],
			},
			submittedAt: Date.now(),
		});

		const statusSpy = vi.spyOn(quizzesApi, 'getSubmissionStatus').mockResolvedValue({
			status: 'Committed',
			resultId: 88,
		});

		const { wrapper, getPath } = createWrapper();
		renderHook(() => useSubmitAttempt({ quiz: QUIZ, userId: 42, closeConfirm: () => {} }), {
			wrapper,
		});

		await waitFor(() => {
			expect(statusSpy).toHaveBeenCalledWith(pendingKey);
			expect(getPath()).toBe('/quizzes/10/results/88');
		});
		expect(loadPendingSubmission(42, scopeKey)).toBeNull();
	});

	it('navigates to result if abort races and server returns Committed', async () => {
		const scopeKey = buildSubmissionScopeKey({ quizId: 10, publishedId: 55 });
		const pendingKey = 'aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee';
		savePendingSubmission({
			userId: 42,
			scopeKey,
			clientSubmissionId: pendingKey,
			payload: {
				quizId: 10,
				publishedId: 55,
				timeTaken: 12,
				clientSubmissionId: pendingKey,
				resultAnswers: [{ questionId: 100, answerId: 1001 }],
			},
			submittedAt: Date.now(),
		});

		vi.spyOn(quizzesApi, 'getSubmissionStatus').mockResolvedValue({
			status: 'NotFound',
			resultId: null,
		});
		vi.spyOn(quizzesApi, 'abortSubmission').mockResolvedValue({
			status: 'Committed',
			resultId: 91,
		});

		const { wrapper, getPath } = createWrapper();
		const { result } = renderHook(
			() => useSubmitAttempt({ quiz: QUIZ, userId: 42, closeConfirm: () => {} }),
			{ wrapper },
		);

		await waitFor(() => expect(result.current.uncertain && !result.current.checking).toBe(true));
		await act(async () => {
			await result.current.abortPendingSubmission();
		});
		expect(getPath()).toBe('/quizzes/10/results/91');
	});

	it('ignores pending submission saved for another user', async () => {
		const scopeKey = buildSubmissionScopeKey({ quizId: 10, publishedId: 55 });
		savePendingSubmission({
			userId: 99,
			scopeKey,
			clientSubmissionId: '99999999-9999-4999-8999-999999999999',
			payload: {
				quizId: 10,
				publishedId: 55,
				timeTaken: 10,
				clientSubmissionId: '99999999-9999-4999-8999-999999999999',
				resultAnswers: [],
			},
			submittedAt: Date.now(),
		});

		const statusSpy = vi.spyOn(quizzesApi, 'getSubmissionStatus');
		const { wrapper } = createWrapper();
		const { result } = renderHook(
			() => useSubmitAttempt({ quiz: QUIZ, userId: 42, closeConfirm: () => {} }),
			{ wrapper },
		);

		expect(result.current.uncertain).toBe(false);
		expect(statusSpy).not.toHaveBeenCalled();
	});

	it('keeps a rejected resend until abort confirms a deleted result', async () => {
		const scopeKey = buildSubmissionScopeKey({ quizId: 10, publishedId: 55 });
		const pendingKey = '44444444-5555-4666-8777-888888888888';
		savePendingSubmission({
			userId: 42,
			scopeKey,
			clientSubmissionId: pendingKey,
			payload: {
				quizId: 10,
				publishedId: 55,
				timeTaken: 10,
				clientSubmissionId: pendingKey,
				resultAnswers: [{ questionId: 100, answerId: 1001 }],
			},
			submittedAt: Date.now(),
		});

		vi.spyOn(quizzesApi, 'getSubmissionStatus').mockResolvedValue({
			status: 'NotFound',
			resultId: null,
		});
		const abortSpy = vi
			.spyOn(quizzesApi, 'abortSubmission')
			.mockResolvedValueOnce({ status: 'NotFound', resultId: null })
			.mockResolvedValueOnce({ status: 'Committed', resultId: null });

		const { wrapper } = createWrapper();
		const { result } = renderHook(
			() => useSubmitAttempt({ quiz: QUIZ, userId: 42, closeConfirm: () => {} }),
			{ wrapper },
		);

		await waitFor(() => expect(result.current.uncertain && !result.current.checking).toBe(true));

		const pending = loadPendingSubmission(42, scopeKey);
		vi.spyOn(quizzesApi, 'submitResult').mockRejectedValueOnce(
			new ApiError({ title: 'Forbidden', message: 'Forbidden', status: 403, isNetworkError: false }),
		);
		await act(async () => {
			await result.current.resendSubmission();
		});
		expect(loadPendingSubmission(42, scopeKey)?.payload).toEqual(pending?.payload);
		expect(result.current.hasFrozenPayload).toBe(true);

		await act(async () => {
			await result.current.abortPendingSubmission();
		});
		expect(abortSpy).toHaveBeenCalledTimes(1);
		expect(result.current.uncertain).toBe(true);
		expect(loadPendingSubmission(42, scopeKey)?.clientSubmissionId).toBe(pendingKey);

		await act(async () => {
			await result.current.abortPendingSubmission();
		});
		expect(abortSpy).toHaveBeenCalledTimes(2);
		expect(result.current.uncertain).toBe(false);
		expect(result.current.hasFrozenPayload).toBe(false);
		expect(loadPendingSubmission(42, scopeKey)).toBeNull();
	});

	it('flags storageUnavailable when sessionStorage.setItem fails and still allows in-memory retry', async () => {
		vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
			throw new DOMException('Quota exceeded', 'QuotaExceededError');
		});
		const submitSpy = vi
			.spyOn(quizzesApi, 'submitResult')
			.mockRejectedValueOnce(
				new ApiError({
					title: 'Timeout',
					message: 'Timeout',
					status: 408,
					isNetworkError: false,
				}),
			)
			.mockResolvedValueOnce(102);
		vi.spyOn(quizzesApi, 'getSubmissionStatus').mockResolvedValue({
			status: 'NotFound',
			resultId: null,
		});

		const { wrapper, getPath } = createWrapper();
		const { result } = renderHook(
			() => useSubmitAttempt({ quiz: QUIZ, userId: 42, closeConfirm: () => {} }),
			{ wrapper },
		);

		await act(async () => {
			await result.current.submit(19, [{ questionId: 100, answerId: 1001 }]);
		});

		expect(result.current.storageUnavailable).toBe(true);
		expect(result.current.uncertain).toBe(true);

		const firstKey = submitSpy.mock.calls[0][0].clientSubmissionId;
		await act(async () => {
			await result.current.resendSubmission();
		});
		expect(submitSpy.mock.calls[1][0].clientSubmissionId).toBe(firstKey);
		expect(getPath()).toBe('/quizzes/10/results/102');
	});
});
