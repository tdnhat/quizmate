import { localize } from '@/lib/language';
import { useEffect, type ReactNode } from 'react';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/shared/ui/tooltip';
import { QUIZ_STUDIO_MESSAGES as M } from '../configurations/messages.const';

interface Props {
	settings?: boolean;
	checklist: ReactNode;
	actions: ReactNode;
	publishDisabledReason?: string;
	isPublishing: boolean;
	onPublish: () => void;
}

export function StudioActionBarView({
	settings,
	checklist,
	actions,
	publishDisabledReason,
	isPublishing,
	onPublish,
}: Props) {
	useEffect(() => {
		const keydown = (event: KeyboardEvent) => {
			if (
				event.defaultPrevented ||
				event.repeat ||
				event.isComposing ||
				!event.shiftKey ||
				event.ctrlKey ||
				event.metaKey ||
				event.altKey ||
				event.key.toLowerCase() !== 'p'
			)
				return;
			if (
				publishDisabledReason ||
				isPublishing ||
				document.querySelector('[role="dialog"],[role="alertdialog"]')
			)
				return;
			if (
				event.target instanceof Element &&
				event.target.closest('input,textarea,select,[contenteditable=true],[role=textbox]')
			)
				return;
			event.preventDefault();
			onPublish();
		};
		document.addEventListener('keydown', keydown);
		return () => document.removeEventListener('keydown', keydown);
	}, [publishDisabledReason, isPublishing, onPublish]);
	const publish = (
		<button
			type="button"
			className="studio-publish"
			aria-keyshortcuts="Shift+P"
			disabled={Boolean(publishDisabledReason) || isPublishing}
			aria-busy={isPublishing}
			onClick={onPublish}
		>
			<span>
				{isPublishing
					? M.publishingButton
					: settings
						? localize('Publish now', 'Xuất bản ngay')
						: M.publishButton}
			</span>
			{!isPublishing && (
				<kbd aria-hidden="true" className="hidden text-[11px] font-normal xl:inline">
					⇧P
				</kbd>
			)}
		</button>
	);
	return (
		<div
			role="region"
			aria-label={M.actionBarLabel}
			className="flex flex-wrap items-center gap-2"
		>
			<div className="flex flex-wrap items-center gap-1">{checklist}</div>

			<div className="flex flex-wrap items-center gap-1 xl:hidden">{actions}</div>
			{publishDisabledReason ? (
				<Tooltip delay={300}>
					<TooltipTrigger>
						<span tabIndex={0} aria-label={publishDisabledReason}>
							{publish}
						</span>
					</TooltipTrigger>
					<TooltipContent side="bottom" className="max-w-60 text-xs font-medium">
						{publishDisabledReason}
					</TooltipContent>
				</Tooltip>
			) : (
				publish
			)}
		</div>
	);
}
