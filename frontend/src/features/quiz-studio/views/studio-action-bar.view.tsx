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
 * One action group remains available while editing, including on narrow screens.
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
			className="fixed inset-x-4 bottom-[max(1rem,env(safe-area-inset-bottom))] z-40 mx-auto grid max-w-lg grid-cols-2 items-center gap-2 rounded-lg border border-border-default bg-surface p-2 shadow-lg sm:grid-cols-[minmax(0,1fr)_auto_auto]"
		>
			<span className="col-span-2 min-w-0 px-2 text-sm text-text-secondary [overflow-wrap:anywhere] sm:col-span-1">
				{isDirty ? QUIZ_STUDIO_MESSAGES.actionBarUnsaved : publishStateLabel}
			</span>
			<Button type="button" variant="outline" size="sm" disabled={disabled} onClick={onSave}>
				{isSaving && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
				{isSaving
					? QUIZ_STUDIO_MESSAGES.savingDraftButton
					: QUIZ_STUDIO_MESSAGES.saveDraftButton}
			</Button>
			<Button type="button" size="sm" disabled={disabled} onClick={onPublish}>
				{isPublishing && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
				{isPublishing
					? QUIZ_STUDIO_MESSAGES.publishingButton
					: QUIZ_STUDIO_MESSAGES.publishButton}
			</Button>
		</div>
	);
}
