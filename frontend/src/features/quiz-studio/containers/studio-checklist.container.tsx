import { AlertTriangle, Check } from '@/shared/icons';
import type { UseFormReturn } from 'react-hook-form';
import type { PublishValidationError } from '@/shared/api/api-error';
import { Button } from '@/shared/ui/button';
import { Popover, PopoverContent, PopoverTrigger } from '@/shared/ui/popover';
import { QUIZ_STUDIO_MESSAGES } from '../configurations/messages.const';
import type { QuizStudioFormValues } from '../configurations/quiz-studio.schema';
import { type ServerPublishCheck, usePublishChecklist } from '../hooks/use-publish-checklist';
import { PublishChecklistView } from '../views/publish-checklist.view';

interface Props {
	blocked: boolean;
	form: UseFormReturn<QuizStudioFormValues>;
	serverCheck: ServerPublishCheck | undefined;
	suppressErrors?: boolean;
	open: boolean;
	onOpenChange: (open: boolean) => void;
	onSelect: (error: PublishValidationError) => void;
}

/** The "Ready" or "N issues" button and its list. It re-renders as the author types; the studio does not. */
export function StudioChecklistContainer({
	form,
	serverCheck,
	blocked,
	suppressErrors = false,
	open,
	onOpenChange,
	onSelect,
}: Props) {
	const checklist = usePublishChecklist(form, serverCheck);
	if (blocked && !checklist.length) return null;
	const showWarning = !suppressErrors && checklist.length > 0;
	return (
		<Popover open={open} onOpenChange={onOpenChange}>
			<PopoverTrigger>
				<Button variant="ghost" size="sm"
					className={showWarning ? 'min-h-11 bg-warning-subtle text-warning-foreground'
						: checklist.length ? 'min-h-11' : 'min-h-11 text-success-foreground'}>
					{showWarning && <AlertTriangle aria-hidden="true" />}
					{!checklist.length && <Check aria-hidden="true" />}
					{suppressErrors && checklist.length
						? QUIZ_STUDIO_MESSAGES.checkBeforePublish
						: checklist.length
							? QUIZ_STUDIO_MESSAGES.issues(checklist.length)
							: QUIZ_STUDIO_MESSAGES.ready}
				</Button>
			</PopoverTrigger>
			<PopoverContent className="w-[380px] max-w-[90vw] max-h-[min(65dvh,var(--available-height))] overscroll-contain">
				{checklist.length ? (
					<PublishChecklistView
						errors={checklist}
						onSelect={(error) => {
							onOpenChange(false);
							onSelect(error);
						}}
					/>
				) : (
					<p>{QUIZ_STUDIO_MESSAGES.ready}</p>
				)}
			</PopoverContent>
		</Popover>
	);
}
