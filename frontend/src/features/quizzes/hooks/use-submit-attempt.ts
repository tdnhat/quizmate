import { useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { APP_ROUTES } from '@/config/app-routes';
import { isApiError } from '@/shared/api/api-error';
import { notify } from '@/shared/notify';
import { TAKE_QUIZ_MESSAGES as M } from '../configurations/messages.const';
import type { SubmitResultAnswerRequest } from '../models/request/submit-result.request';
import type { TakeQuizResponse } from '../models/response/quiz.response';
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

/**
 * Hands in an attempt and goes to its results. Errors are shown here; `submit` resolves to false
 * only when the player should try again from where they are, and never rejects.
 */
export function useSubmitAttempt({
	quiz,
	assignment,
	retryOfResultId,
	onSubmitted,
	closeConfirm,
}: UseSubmitAttemptOptions) {
	const navigate = useNavigate();
	const submitMutation = useSubmitResultMutation();
	const [checking, setChecking] = useState(false);
	const [uncertain, setUncertain] = useState(false);
	// Set before navigating to the results, so the leave guard lets that navigation through.
	const submittedRef = useRef(false);

	const checkSubmission = async () => {
		if (!assignment) return;
		setChecking(true);
		try {
			const resultId = await assignment.check();
			if (resultId) {
				submittedRef.current = true;
				assignment.refresh();
				navigate(APP_ROUTES.quizResults(quiz.id, resultId), { replace: true });
			} else {
				setUncertain(false);
				notify.info(M.retryAllowed);
			}
		} catch (error) {
			notify.error(error);
		} finally {
			setChecking(false);
		}
	};

	const submit = async (timeTaken: number, resultAnswers: SubmitResultAnswerRequest[]) => {
		if (checking || uncertain || submittedRef.current) return true;
		submittedRef.current = true;
		try {
			const resultId = await submitMutation.mutateAsync({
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
				resultAnswers,
			});
			onSubmitted?.();
			assignment?.refresh();
			navigate(APP_ROUTES.quizResults(quiz.id, resultId), { replace: true });
			return true;
		} catch (error) {
			submittedRef.current = false;
			const unknownOutcome = isUnknownOutcome(error);
			if (assignment && unknownOutcome) {
				closeConfirm();
				setUncertain(true);
				await checkSubmission();
				return true;
			}
			notify.error(error);
			return false;
		}
	};

	return {
		submit,
		checkSubmission,
		submittedRef,
		isPending: submitMutation.isPending,
		checking,
		uncertain,
	};
}
