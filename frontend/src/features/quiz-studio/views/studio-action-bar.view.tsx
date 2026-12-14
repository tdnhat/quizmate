import type { ReactNode } from 'react';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/shared/ui/tooltip';
import { Button } from '@/shared/ui/button';
import { QUIZ_STUDIO_MESSAGES } from '../configurations/messages.const';

export interface StudioActionBarViewProps {
	settings: ReactNode;
	checklist: ReactNode;
	publishDisabledReason?: string;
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
	checklist,
	publishDisabledReason,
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
	const saveReason = isSaving ? QUIZ_STUDIO_MESSAGES.waitForSave
		: !isDirty ? QUIZ_STUDIO_MESSAGES.noEdits : undefined;
	return (
		<div
			role="region"
			aria-label={QUIZ_STUDIO_MESSAGES.actionBarLabel}
			className="grid shrink-0 grid-cols-2 items-center gap-2 rounded-lg border border-border-default bg-surface p-2 @2xl:grid-cols-[minmax(0,1fr)_auto_auto_auto_auto]"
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
			{checklist}
			<Action
				secondary
				reason={saveReason}
				disabled={disabled || !isDirty}
				onClick={onSave}
				label={isSaving ? QUIZ_STUDIO_MESSAGES.savingDraftButton : QUIZ_STUDIO_MESSAGES.saveDraftButton}
			/>
			<Action
				reason={publishDisabledReason}
				disabled={disabled || Boolean(publishDisabledReason)}
				onClick={onPublish}
				label={isPublishing ? QUIZ_STUDIO_MESSAGES.publishingButton : QUIZ_STUDIO_MESSAGES.publishButton}
			/>
		</div>
	);
}

function Action({ reason, disabled, label, onClick, secondary }: {
	reason?: string;
	disabled: boolean;
	label: string;
	onClick: () => void;
	secondary?: boolean;
}) {
	const button = (
		<Button variant={secondary ? 'outline' : 'default'} size="sm" className="min-h-11 w-full"
			disabled={disabled} onClick={onClick}>
			{label}
		</Button>
	);
	if (!reason) return button;
	return (
		<Tooltip delay={300}>
			<TooltipTrigger>
				<span tabIndex={0} aria-label={reason}>{button}</span>
			</TooltipTrigger>
			<TooltipContent side="bottom" className="max-w-60 text-xs font-medium">
				{reason}
			</TooltipContent>
		</Tooltip>
	);
}
