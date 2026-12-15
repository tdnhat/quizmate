import { useCallback, useState } from 'react';
import type { DraftVersion } from '@/shared/types/ids';

/** What the studio knows about the saved draft and its publication, kept as one value. */
export interface StudioDraftState {
	quizId?: number;
	draftVersion?: DraftVersion;
	status?: string;
	hasPublishedVersion: boolean;
	hasUnpublishedChanges: boolean;
}

interface SavedDraftFacts {
	id: number;
	/** Absent only from responses that are not drafts. */
	draftVersion?: DraftVersion;
	status: string;
	publishedId: number | null;
	hasUnpublishedChanges: boolean;
}

/** The state a save response or a fetched draft describes. */
export function toDraftState(draft: SavedDraftFacts): StudioDraftState {
	return {
		quizId: draft.id,
		draftVersion: draft.draftVersion,
		status: draft.status,
		hasPublishedVersion: draft.publishedId !== null,
		hasUnpublishedChanges: draft.hasUnpublishedChanges,
	};
}

export function useStudioDraftState(quizId: number | undefined) {
	const [state, setState] = useState<StudioDraftState>({
		quizId,
		hasPublishedVersion: false,
		hasUnpublishedChanges: false,
	});
	const applyDraftState = useCallback(
		(patch: Partial<StudioDraftState>) => setState((previous) => ({ ...previous, ...patch })),
		[],
	);
	return [state, applyDraftState] as const;
}
