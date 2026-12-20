import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { APP_ROUTES } from '@/config/app-routes';
import { isApiError } from '@/shared/api/api-error';
import { notify } from '@/shared/notify';
import { quizzesApi } from '../api/quizzes.api';
import { TAKE_QUIZ_MESSAGES as M } from '../configurations/messages.const';
import type {
	SubmitResultAnswerRequest,
	SubmitResultRequest,
} from '../models/request/submit-result.request';
import type { TakeQuizResponse } from '../models/response/quiz.response';
import {
	buildSubmissionScopeKey,
	clearPendingSubmission,
	loadPendingSubmission,
	savePendingSubmission,
} from '../utils/pending-submission.utility';
import { useSubmitResultMutation } from './quizzes.queries';

export interface AssignedAttempt {
	id: number;
	title: string;
	deadline: string;
	expectedAttemptCount: number;
	refresh: () => void;
	/** The latest result id when the attempt reached the server after all; null when it did not. */
	check: () => Promise<number | null>;
}

export interface UseSubmitAttemptOptions {
	quiz: TakeQuizResponse;
	userId?: number;
	assignment?: AssignedAttempt;
	retryOfResultId?: number;
	onSubmitted?: () => void;
	closeConfirm: () => void;
}

/** A failure that may still have reached the server, so a blind resubmit could count twice. */
function isUnknownOutcome(error: unknown): boolean {
	return (
		!isApiError(error) ||
		error.isNetworkError ||
		error.status === 0 ||
		error.status === 409 ||
		error.status >= 500 ||
		error.status === 408
	);
}

function createSubmissionKey(): string {
	return typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
		? crypto.randomUUID()
		: 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
				const r = (Math.random() * 16) | 0;
				const v = c === 'x' ? r : (r & 0x3) | 0x8;
				return v.toString(16);
			});
}

/**
 * Hands in an attempt and goes to its results. Uses a stable clientSubmissionId and frozen
 * payload across retries, persists pending submissions across reloads within the same tab,
 * and supports explicit server-side abort fencing before generating a new submission key.
 */
export function useSubmitAttempt({
	quiz,
	userId,
	assignment,
	retryOfResultId,
	onSubmitted,
	closeConfirm,
}: UseSubmitAttemptOptions) {
	const navigate = useNavigate();
	const submitMutation = useSubmitResultMutation();
	const [checking, setChecking] = useState(false);
	const [aborting, setAborting] = useState(false);
	const [uncertain, setUncertain] = useState(false);
	const [storageUnavailable, setStorageUnavailable] = useState(false);
	// Set before navigating to the results, so the leave guard lets that navigation through.
	const submittedRef = useRef(false);
	const submissionIdRef = useRef<string>(createSubmissionKey());
	const frozenPayloadRef = useRef<SubmitResultRequest | null>(null);
	const hydratedRef = useRef<string | null>(null);

	const scopeKey = useMemo(
		() =>
			buildSubmissionScopeKey({
				quizId: quiz.id,
				publishedId: quiz.publishedId,
				assignmentId: assignment?.id,
				retryOfResultId,
			}),
		[quiz.id, quiz.publishedId, assignment?.id, retryOfResultId],
	);

	const clearPending = useCallback(() => {
		if (userId) clearPendingSubmission(userId, scopeKey);
	}, [userId, scopeKey]);

	const resetToFreshKey = useCallback(() => {
		clearPending();
		submissionIdRef.current = createSubmissionKey();
		frozenPayloadRef.current = null;
		setUncertain(false);
	}, [clearPending]);

	const goToResult = useCallback(
		(resultId: number) => {
			clearPending();
			submittedRef.current = true;
			onSubmitted?.();
			assignment?.refresh();
			navigate(APP_ROUTES.quizResults(quiz.id, resultId), { replace: true });
		},
		[clearPending, onSubmitted, assignment, navigate, quiz.id],
	);

	const checkSubmission = useCallback(
		async (overrideKey?: string) => {
			const key = overrideKey ?? submissionIdRef.current;
			setChecking(true);
			try {
				const status = await quizzesApi.getSubmissionStatus(key);
				if (status.status === 'Committed') {
					if (typeof status.resultId === 'number' && status.resultId > 0) {
						goToResult(status.resultId);
					} else if (status.resultId === null) {
						resetToFreshKey();
						notify.info(M.submissionDeleted);
					} else {
						setUncertain(true);
						notify.error(M.verifySubmission);
					}
				} else if (status.status === 'Aborted') {
					resetToFreshKey();
					notify.info(M.submissionCancelled);
				} else if (status.status === 'NotFound') {
					// NotFound does NOT prove the earlier request failed or cannot still commit.
					// Keep uncertain state and keep the same clientSubmissionId.
					setUncertain(true);
					notify.info(M.submissionStillPending);
				} else {
					setUncertain(true);
					notify.error(M.verifySubmission);
				}
			} catch (error) {
				setUncertain(true);
				notify.error(error);
			} finally {
				setChecking(false);
			}
		},
		[goToResult, resetToFreshKey],
	);

	// Restore an in-flight/unconfirmed submission after page reload in the same tab.
	useEffect(() => {
		if (!userId) return;
		const token = `${userId}:${scopeKey}`;
		if (hydratedRef.current === token) return;
		hydratedRef.current = token;
		const pending = loadPendingSubmission(userId, scopeKey);
		if (!pending) return;
		submissionIdRef.current = pending.clientSubmissionId;
		frozenPayloadRef.current = pending.payload;
		setUncertain(true);
		void checkSubmission(pending.clientSubmissionId);
	}, [userId, scopeKey, checkSubmission]);

	const executeSubmit = useCallback(
		async (payload: SubmitResultRequest, isResend = false) => {
			if (userId) {
				const saved = savePendingSubmission({
					userId,
					scopeKey,
					clientSubmissionId: payload.clientSubmissionId!,
					payload,
					submittedAt: Date.now(),
				});
				setStorageUnavailable(!saved);
				if (!saved) {
					notify.error(M.submissionStorageUnavailable);
				}
			}
			try {
				const resultId = await submitMutation.mutateAsync(payload);
				goToResult(resultId);
				return true;
			} catch (error) {
				submittedRef.current = false;
				if (isUnknownOutcome(error)) {
					closeConfirm();
					setUncertain(true);
					await checkSubmission(payload.clientSubmissionId);
					return true;
				}
				// A rejected resend says nothing about the original in-flight request.
				if (!isResend) {
					clearPending();
					frozenPayloadRef.current = null;
				}
				notify.error(error);
				return false;
			}
		},
		[userId, scopeKey, submitMutation, goToResult, closeConfirm, checkSubmission, clearPending],
	);

	const submit = async (timeTaken: number, resultAnswers: SubmitResultAnswerRequest[]) => {
		if (checking || aborting || uncertain || submittedRef.current) return true;
		submittedRef.current = true;
		if (!frozenPayloadRef.current) {
			frozenPayloadRef.current = {
				...(assignment
					? {
							assignmentId: assignment.id,
							expectedAttemptCount: assignment.expectedAttemptCount,
						}
					: {}),
				...(retryOfResultId ? { retryOfResultId } : {}),
				quizId: quiz.id,
				publishedId: quiz.publishedId,
				timeTaken,
				clientSubmissionId: submissionIdRef.current,
				resultAnswers,
			};
		}
		return executeSubmit(frozenPayloadRef.current);
	};

	const resendSubmission = async () => {
		if (checking || aborting || submittedRef.current || !frozenPayloadRef.current) return;
		submittedRef.current = true;
		await executeSubmit(frozenPayloadRef.current, true);
	};

	const abortPendingSubmission = async () => {
		if (checking || aborting || submittedRef.current) return;
		setAborting(true);
		try {
			const status = await quizzesApi.abortSubmission(submissionIdRef.current);
			if (status.status === 'Committed') {
				if (typeof status.resultId === 'number' && status.resultId > 0) {
					goToResult(status.resultId);
				} else if (status.resultId === null) {
					resetToFreshKey();
					notify.info(M.submissionDeleted);
				} else {
					// Malformed resultId cannot confirm navigation or safe reset; stay uncertain.
					setUncertain(true);
					notify.error(M.verifySubmission);
				}
			} else if (status.status === 'Aborted') {
				resetToFreshKey();
				notify.info(M.submissionCancelled);
			} else {
				// Only clear pending when server explicitly confirms Aborted.
				setUncertain(true);
				notify.error(M.verifySubmission);
			}
		} catch (error) {
			setUncertain(true);
			notify.error(error);
		} finally {
			setAborting(false);
		}
	};

	return {
		submit,
		checkSubmission,
		resendSubmission,
		abortPendingSubmission,
		hasFrozenPayload: Boolean(frozenPayloadRef.current),
		storageUnavailable,
		submittedRef,
		isPending: submitMutation.isPending,
		checking,
		aborting,
		uncertain,
	};
}
