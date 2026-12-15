import { useState } from 'react';
import { getApiErrorMessage, isApiError } from '@/shared/api/api-error';
import type { DraftVersion } from '@/shared/types/ids';
import { useManageDraftMutation } from './quiz-studio.queries';

export type DraftManagementAction = 'discard' | 'archive';

interface DraftManagementOptions {
	quizId: number | undefined;
	draftVersion: DraftVersion | undefined;
	/** Why archive and discard are unavailable right now, or undefined when they are allowed. */
	blockedReason: string | undefined;
	markStale: () => void;
	onArchived: () => void;
	onDiscarded: (id: number) => Promise<void>;
}

/** Archive and discard, each behind a confirmation dialog that stays open on failure. */
export function useDraftManagement({
	quizId,
	draftVersion,
	blockedReason,
	markStale,
	onArchived,
	onDiscarded,
}: DraftManagementOptions) {
	const manageDraft = useManageDraftMutation();
	const [action, setAction] = useState<DraftManagementAction>();
	const [error, setError] = useState<string>();

	async function confirm() {
		if (!quizId || !action || blockedReason || draftVersion == null) return;
		setError(undefined);
		try {
			await manageDraft.mutateAsync({ id: quizId, action, version: draftVersion });
		} catch (failure) {
			if (isApiError(failure) && failure.status === 409) {
				markStale();
				return;
			}
			setError(getApiErrorMessage(failure));
			throw failure;
		}
		if (action === 'archive') onArchived();
		else await onDiscarded(quizId);
	}

	function close() {
		setAction(undefined);
		setError(undefined);
	}

	return { action, open: setAction, close, confirm, error };
}
