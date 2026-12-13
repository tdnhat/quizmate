import { Loader2 } from '@/shared/icons';
import { Button } from '@/shared/ui/button';
import { QUIZ_STUDIO_MESSAGES } from '../configurations/messages.const';

export interface StudioActionBarViewProps {
	isDirty: boolean;
	/** Publish state to show when there are no unsaved edits; null shows nothing. */
	publishStateLabel: string | null;
	isSaving: boolean;
	isPublishing: boolean;
	disabled: boolean;
	onSave: () => void;
	onPublish: () => void;
}

/**
 * Save Draft / Publish kept in reach once the page header scrolls away on long quizzes.
 * Floats at the bottom centre so it clears the toasts (bottom right) and the sidebar.
 */
export function StudioActionBarView({
	isDirty,
	publishStateLabel,
	isSaving,
	isPublishing,
	disabled,
	onSave,
	onPublish,
}: StudioActionBarViewProps) {
	return (
		<div
			role="region"
			aria-label={QUIZ_STUDIO_MESSAGES.actionBarLabel}
			className="fixed inset-x-4 bottom-4 z-40 mx-auto flex max-w-md items-center gap-2 rounded-xl border border-border-default bg-surface p-2 shadow-lg"
		>
			<span className="min-w-0 flex-1 truncate px-2 text-sm text-text-secondary">
				{isDirty ? QUIZ_STUDIO_MESSAGES.actionBarUnsaved : publishStateLabel}
			</span>
			<Button type="button" variant="outline" size="sm" disabled={disabled} onClick={onSave}>
				{isSaving && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
				{isSaving
					? QUIZ_STUDIO_MESSAGES.savingDraftButton
					: QUIZ_STUDIO_MESSAGES.saveDraftButton}
			</Button>
			<Button
				type="button"
				size="sm"
				disabled={disabled}
				onClick={onPublish}
				className="bg-brand text-brand-foreground hover:bg-brand-hover"
			>
				{isPublishing && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
				{isPublishing
					? QUIZ_STUDIO_MESSAGES.publishingButton
					: QUIZ_STUDIO_MESSAGES.publishButton}
			</Button>
		</div>
	);
}
