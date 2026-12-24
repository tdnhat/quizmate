import { curriculumKeys } from '@/features/curriculum';
import { useQueryClient } from '@tanstack/react-query';
import { useEffect, useRef, useState } from 'react';
import { type QuizResponse, quizzesKeys } from '@/features/quizzes';
import {
	getApiErrorMessage,
	isApiError,
	type PublishValidationError,
} from '@/shared/api/api-error';
import { libraryKey } from '@/shared/api/library-key';
import { MessageContentType, WebSocketAction } from '@/shared/api/realtime/realtime-codes';
import { realtimeClient } from '@/shared/api/realtime/realtime-client';
import { useRealtime } from '@/shared/api/realtime/use-realtime';
import { notify } from '@/shared/notify';
import type { DraftVersion } from '@/shared/types/ids';
import { quizStudioApi } from '../api/quiz-studio.api';
import { QUIZ_STUDIO_MESSAGES } from '../configurations/messages.const';
import type { QuizPublishValidationResponse } from '../models/response/quiz-draft.response';
import {
	type PublishPollOutcome,
	pollPublishTracking,
} from '../utils/poll-publish-tracking.utility';
import { fetchFreshDraft, usePublishQuizMutation } from './quiz-studio.queries';
import type { StudioDraftState } from './use-studio-draft-state';

export interface PublishConfirmation {
	id: number;
	check: QuizPublishValidationResponse;
}

interface PublishFlowOptions {
	mode: 'create' | 'edit';
	quizId: number | undefined;
	token: string | null | undefined;
	refetchDraft: () => Promise<{ data?: QuizResponse; isError: boolean }>;
	applyDraftState: (patch: Partial<StudioDraftState>) => void;
	markStale: () => void;
	showServerErrors: (errors: PublishValidationError[]) => void;
}

/**
 * Runs a confirmed publish to its end. The outcome may come from the response, a realtime push or polling,
 * whichever answers first; a dropped request is checked against the saved draft before it counts as failed.
 */
export function usePublishFlow({
	mode,
	quizId,
	token,
	refetchDraft,
	applyDraftState,
	markStale,
	showServerErrors,
}: PublishFlowOptions) {
	const queryClient = useQueryClient();
	const publishMutation = usePublishQuizMutation();
	const [isPublishing, setIsPublishing] = useState(false);
	const [publishFailure, setPublishFailure] = useState<string | null>(null);
	const [confirmation, setConfirmation] = useState<PublishConfirmation>();
	const refreshSequence = useRef(0);
	const pollRef = useRef<AbortController | null>(null);

	useEffect(() => () => pollRef.current?.abort(), []);

	function finishPublish(id: number, succeeded: boolean, errorMessage?: string | null) {
		pollRef.current?.abort();
		pollRef.current = null;
		const sequence = ++refreshSequence.current;
		setIsPublishing(false);
		if (!succeeded) {
			setPublishFailure(errorMessage || QUIZ_STUDIO_MESSAGES.toasts.publishFailed);
			return;
		}
		setPublishFailure(null);
		applyDraftState({
			hasUnpublishedChanges: false,
			status: 'Published',
			hasPublishedVersion: true,
		});
		if (mode === 'edit') {
			// Publishing changes the draft row, so the next save needs its new version.
			setIsPublishing(true);
			void refetchDraft()
				.then(({ data, isError }) => {
					// Realtime and tracking can both finish the same publish. A superseded
					// refetch can resolve with the pre-publish cached draft.
					if (sequence !== refreshSequence.current) return;
					if (isError || !data || data.hasUnpublishedChanges) markStale();
					else applyDraftState({ draftVersion: data.draftVersion });
				})
				.finally(() => {
					if (sequence === refreshSequence.current) setIsPublishing(false);
				});
		}
		void queryClient.invalidateQueries({ queryKey: libraryKey });
		void queryClient.invalidateQueries({ queryKey: quizzesKeys.lists() });
		void queryClient.invalidateQueries({ queryKey: curriculumKeys.subjects() });
		void queryClient.invalidateQueries({ queryKey: curriculumKeys.subjectSlugs() });
		void queryClient.invalidateQueries({ queryKey: quizzesKeys.detail(id) });
	}

	/** A timed-out or dropped publish request may still have been applied on the server. */
	async function reconcileUnansweredPublish(id: number) {
		try {
			const draft = await fetchFreshDraft(queryClient, id);
			if (draft.status === 'Published' && !draft.hasUnpublishedChanges) {
				finishPublish(id, true);
				return;
			}
		} catch {
			// The read failed too; report the publish as not confirmed below.
		}
		setIsPublishing(false);
		setPublishFailure(QUIZ_STUDIO_MESSAGES.publishUnconfirmed);
	}

	useRealtime<{ quizId?: number; errorMessage?: string }>(
		WebSocketAction.QuizPublish,
		[MessageContentType.QuizPublishSucceeded, MessageContentType.QuizPublishFailed],
		(payload, envelope) => {
			if (!quizId || (payload?.quizId && payload.quizId !== quizId)) return;
			finishPublish(
				quizId,
				envelope.data.messageContentType === MessageContentType.QuizPublishSucceeded,
				payload?.errorMessage,
			);
		},
		{ enabled: Boolean(quizId) },
	);

	function pollUntilDone(id: number, trackingId: number) {
		pollRef.current?.abort();
		const controller = new AbortController();
		pollRef.current = controller;
		pollPublishTracking(() => quizStudioApi.getPublishTracking(id, String(trackingId)), {
			signal: controller.signal,
		})
			.then((outcome: PublishPollOutcome) => {
				if (outcome.kind === 'cancelled') return;
				if (outcome.kind === 'final') {
					finishPublish(
						id,
						outcome.tracking.status === 'Succeeded',
						outcome.tracking.errorMessage,
					);
					return;
				}
				pollRef.current = null;
				setIsPublishing(false);
				notify.info(QUIZ_STUDIO_MESSAGES.toasts.publishTimedOut);
			})
			.catch((error: unknown) => {
				if (controller.signal.aborted) return;
				pollRef.current = null;
				setIsPublishing(false);
				setPublishFailure(getApiErrorMessage(error));
			});
	}

	async function confirmPublish() {
		if (!confirmation || isPublishing) return;
		const { id, check } = confirmation;
		setConfirmation(undefined);
		setIsPublishing(true);
		if (token && !realtimeClient.connectionId) {
			try {
				await realtimeClient.connect(token);
			} catch {
				// Polling reports the outcome when realtime cannot connect.
			}
		}

		try {
			const response = await publishMutation.mutateAsync({
				id,
				expectedDraftVersion: check.draftVersion as DraftVersion,
			});
			if (response.status === 'Succeeded' || response.status === 'Failed') {
				finishPublish(id, response.status === 'Succeeded', response.errorMessage);
				return;
			}
			pollUntilDone(id, response.trackingId);
		} catch (error) {
			if (isApiError(error) && error.isNetworkError) {
				await reconcileUnansweredPublish(id);
				return;
			}
			setIsPublishing(false);
			if (isApiError(error)) {
				if (error.status === 409) {
					markStale();
					return;
				}
				if (error.publishErrors && error.publishErrors.length > 0) {
					showServerErrors(error.publishErrors);
					return;
				}
			}
			notify.error(error);
		}
	}

	return {
		isPublishing,
		setIsPublishing,
		publishFailure,
		setPublishFailure,
		confirmation,
		setConfirmation,
		confirmPublish,
	};
}
