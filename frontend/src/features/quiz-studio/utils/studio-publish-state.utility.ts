/**
 * Where the quiz in the studio stands with publishing. The API's `hasUnpublishedChanges` is
 * false for a quiz that was never published, so it cannot tell "nothing published yet" apart
 * from "published and up to date" on its own.
 */
export type StudioPublishState =
	| 'unsaved'
	| 'neverPublished'
	| 'unpublishedChanges'
	| 'published'
	| 'archived';

export interface StudioPublishFacts {
	quizId: number | undefined;
	status: string | undefined;
	hasPublishedVersion: boolean;
	hasUnpublishedChanges: boolean;
}

export function getStudioPublishState({
	quizId,
	status,
	hasPublishedVersion,
	hasUnpublishedChanges,
}: StudioPublishFacts): StudioPublishState {
	if (!quizId) return 'unsaved';
	if (status === 'Archived') return 'archived';
	if (!hasPublishedVersion) return 'neverPublished';
	return hasUnpublishedChanges ? 'unpublishedChanges' : 'published';
}
