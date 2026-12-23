import { localize } from '@/lib/language';
import { type ReactNode, useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { APP_ROUTES } from '@/config/app-routes';
import { isApiError } from '@/shared/api/api-error';
import { notify } from '@/shared/notify';
import { Button } from '@/shared/ui/button';
import { quizzesApi } from '../api/quizzes.api';
import { TAKE_QUIZ_MESSAGES } from '../configurations/messages.const';
import {
	clearPendingSubmission,
	type PendingSubmissionEntry,
} from '../utils/pending-submission.utility';

function isUnknownOutcome(error: unknown): boolean {
	return (
		!isApiError(error) ||
		error.isNetworkError ||
		error.status === 0 ||
		error.status === 408 ||
		error.status === 409 ||
		error.status >= 500
	);
}

export interface PendingSubmissionRecoveryContainerProps {
	entry: PendingSubmissionEntry;
	backLink?: ReactNode;
	onCleared: () => void;
	onCompleted?: () => void;
}

/**
 * Recovers an unconfirmed submission before route-level quiz/assignment gating runs.
 * Keeps the original clientSubmissionId and frozen payload until the server reports either
 * Committed (including a deleted result) or explicitly Aborted.
 */
export function PendingSubmissionRecoveryContainer({
	entry,
	backLink,
	onCleared,
	onCompleted,
}: PendingSubmissionRecoveryContainerProps) {
	const navigate = useNavigate();
	const [checking, setChecking] = useState(false);
	const [resending, setResending] = useState(false);
	const [aborting, setAborting] = useState(false);
	const autoCheckedRef = useRef<string | null>(null);
	const [offline, setOffline] = useState(() => !navigator.onLine);
	useEffect(() => {
		const disconnect = () => {
			autoCheckedRef.current = null;
			setOffline(true);
		};
		const reconnect = () => setOffline(false);
		window.addEventListener('offline', disconnect);
		window.addEventListener('online', reconnect);
		return () => {
			window.removeEventListener('offline', disconnect);
			window.removeEventListener('online', reconnect);
		};
	}, []);

	const goToResult = useCallback(
		(resultId: number) => {
			clearPendingSubmission(entry.userId, entry.scopeKey);
			onCompleted?.();
			navigate(APP_ROUTES.quizResults(entry.payload.quizId, resultId), { replace: true });
		},
		[entry.userId, entry.scopeKey, entry.payload.quizId, onCompleted, navigate],
	);

	const checkPending = useCallback(async () => {
		setChecking(true);
		try {
			const status = await quizzesApi.getSubmissionStatus(entry.clientSubmissionId);
			if (status.status === 'Committed') {
				if (typeof status.resultId === 'number' && status.resultId > 0) {
					goToResult(status.resultId);
				} else if (status.resultId === null) {
					clearPendingSubmission(entry.userId, entry.scopeKey);
					onCleared();
					notify.info(TAKE_QUIZ_MESSAGES.submissionDeleted);
				} else {
					notify.error(TAKE_QUIZ_MESSAGES.verifySubmission);
				}
			} else if (status.status === 'Aborted') {
				clearPendingSubmission(entry.userId, entry.scopeKey);
				onCleared();
				notify.info(TAKE_QUIZ_MESSAGES.submissionCancelled);
			} else if (status.status === 'NotFound') {
				// NotFound does NOT prove failure; keep recovery UI and original key/payload.
				notify.info(TAKE_QUIZ_MESSAGES.submissionStillPending);
			} else {
				notify.error(TAKE_QUIZ_MESSAGES.verifySubmission);
			}
		} catch (error) {
			notify.error(error);
		} finally {
			setChecking(false);
		}
	}, [entry.clientSubmissionId, entry.userId, entry.scopeKey, goToResult, onCleared]);

	useEffect(() => {
		const token = `${entry.userId}:${entry.clientSubmissionId}`;
		if (offline || checking || resending || aborting || autoCheckedRef.current === token) return;
		autoCheckedRef.current = token;
		void checkPending();
	}, [entry.userId, entry.clientSubmissionId, checkPending, offline, checking, resending, aborting]);

	const resendPending = async () => {
		setResending(true);
		try {
			const resultId = await quizzesApi.submitResult(entry.payload);
			goToResult(resultId);
		} catch (error) {
			if (isUnknownOutcome(error)) {
				await checkPending();
			} else {
				// Keep the key/payload until server fencing confirms Aborted or Committed.
				notify.error(error);
			}
		} finally {
			setResending(false);
		}
	};

	const abortPending = async () => {
		setAborting(true);
		try {
			const status = await quizzesApi.abortSubmission(entry.clientSubmissionId);
			if (status.status === 'Committed') {
				if (typeof status.resultId === 'number' && status.resultId > 0) {
					goToResult(status.resultId);
				} else if (status.resultId === null) {
					clearPendingSubmission(entry.userId, entry.scopeKey);
					onCleared();
					notify.info(TAKE_QUIZ_MESSAGES.submissionDeleted);
				} else {
					notify.error(TAKE_QUIZ_MESSAGES.verifySubmission);
				}
			} else if (status.status === 'Aborted') {
				clearPendingSubmission(entry.userId, entry.scopeKey);
				onCleared();
				notify.info(TAKE_QUIZ_MESSAGES.submissionCancelled);
			} else {
				notify.error(TAKE_QUIZ_MESSAGES.verifySubmission);
			}
		} catch (error) {
			notify.error(error);
		} finally {
			setAborting(false);
		}
	};

	const busy = offline || checking || resending || aborting;
	return (
		<div className="page-reading space-y-4">
			<div
				role="alert"
				className="flex flex-wrap items-center gap-3 rounded-lg border border-border-default bg-surface p-5"
			>
				<p className="w-full text-sm text-text-primary">
					{offline
						? localize('Offline. We will check your submission when you reconnect.', 'Mất kết nối. Bài nộp sẽ được kiểm tra khi có mạng trở lại.')
						: checking
							? localize('Checking submission status…', 'Đang xác minh trạng thái nộp bài…')
							: TAKE_QUIZ_MESSAGES.verifySubmission}
				</p>
				<Button disabled={busy} loading={checking} onClick={() => void checkPending()}>
					{TAKE_QUIZ_MESSAGES.checkSubmission}
				</Button>
				<Button
					variant="outline"
					disabled={busy}
					loading={resending}
					onClick={() => void resendPending()}
				>
					{TAKE_QUIZ_MESSAGES.retrySubmission}
				</Button>
				<Button
					variant="secondary"
					disabled={busy}
					loading={aborting}
					onClick={() => void abortPending()}
				>
					{TAKE_QUIZ_MESSAGES.cancelPendingSubmission}
				</Button>
			</div>
			{backLink}
		</div>
	);
}
