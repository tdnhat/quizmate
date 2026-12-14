import type { ReactNode } from 'react';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/shared/ui/tooltip';
import { Button } from '@/shared/ui/button';
import { QUIZ_STUDIO_MESSAGES as M } from '../configurations/messages.const';

interface Props {
	checklist: ReactNode;
	actions: ReactNode;
	publishDisabledReason?: string;
	saveFailed: boolean;
	isPublishing: boolean;
	onRetry: () => void;
	onPublish: () => void;
}

export function StudioActionBarView({
	checklist, actions, publishDisabledReason, saveFailed, isPublishing, onRetry, onPublish,
}: Props) {
	const publish = (
		<Button
			size="sm"
			className="min-h-11"
			disabled={Boolean(publishDisabledReason) || isPublishing}
			loading={isPublishing}
			onClick={onPublish}
		>
			{isPublishing ? M.publishingButton : M.publishButton}
		</Button>
	);
	return (
		<div role="region" aria-label={M.actionBarLabel} className="flex flex-wrap items-center gap-2">
			{saveFailed && <Button variant="outline" onClick={onRetry}>{M.retrySave}</Button>}
			{checklist}
			{actions}
			{publishDisabledReason ? (
				<Tooltip delay={300}>
					<TooltipTrigger>
						<span tabIndex={0} aria-label={publishDisabledReason}>{publish}</span>
					</TooltipTrigger>
					<TooltipContent side="bottom" className="max-w-60 text-xs font-medium">
						{publishDisabledReason}
					</TooltipContent>
				</Tooltip>
			) : publish}
		</div>
	);
}
