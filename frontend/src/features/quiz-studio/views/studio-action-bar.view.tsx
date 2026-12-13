import type { ReactNode } from 'react';
import { Loader2 } from '@/shared/icons';
import { Button } from '@/shared/ui/button';
import { QUIZ_STUDIO_MESSAGES } from '../configurations/messages.const';

export interface StudioActionBarViewProps {
	settings: ReactNode;
	isDirty: boolean;
	saveFailed: boolean;
	saved: boolean;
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
	settings,
	isDirty,
	saveFailed,
	saved,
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
			className="grid shrink-0 grid-cols-2 items-center gap-2 rounded-lg border border-border-default bg-surface p-2 @2xl:grid-cols-[minmax(0,1fr)_auto_auto_auto]"
		>
			<span
				role="status"
				className="min-w-0 px-2 text-sm text-text-secondary [overflow-wrap:anywhere]"
			>
				{isSaving
					? QUIZ_STUDIO_MESSAGES.saving
					: saveFailed
						? QUIZ_STUDIO_MESSAGES.saveFailed
						: isDirty
							? QUIZ_STUDIO_MESSAGES.actionBarUnsaved
							: saved
								? QUIZ_STUDIO_MESSAGES.saved
								: publishStateLabel}
			</span>
			{settings}
			<Button
				type="button"
				variant="outline"
				size="sm"
				className="min-h-11"
				disabled={disabled}
				onClick={onSave}
			>
				{isSaving && (
					<Loader2 className="h-4 w-4 motion-safe:animate-spin" aria-hidden="true" />
				)}
				{isSaving
					? QUIZ_STUDIO_MESSAGES.savingDraftButton
					: QUIZ_STUDIO_MESSAGES.saveDraftButton}
			</Button>
			<Button
				type="button"
				size="sm"
				className="min-h-11"
				disabled={disabled}
				onClick={onPublish}
			>
				{isPublishing && (
					<Loader2 className="h-4 w-4 motion-safe:animate-spin" aria-hidden="true" />
				)}
				{isPublishing
					? QUIZ_STUDIO_MESSAGES.publishingButton
					: QUIZ_STUDIO_MESSAGES.publishButton}
			</Button>
		</div>
	);
}
