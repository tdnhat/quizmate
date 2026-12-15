import { ConfirmDialog } from '@/shared/ui/confirm-dialog';
import { QUIZ_STUDIO_MESSAGES as M } from '../configurations/messages.const';
import type { DraftManagementAction } from '../hooks/use-draft-management';
import type { QuizPublishValidationResponse } from '../models/response/quiz-draft.response';
import { publishSummary } from '../utils/publish-confirmation.utility';

interface Props {
	management: DraftManagementAction | undefined;
	managementError: string | undefined;
	onConfirmManagement: () => Promise<void>;
	onCloseManagement: () => void;
	publishCheck: QuizPublishValidationResponse | undefined;
	hasPublishedVersion: boolean;
	onConfirmPublish: () => void;
	onClosePublish: () => void;
}

/** The archive or discard confirmation, and the publish confirmation with its summary of what changes. */
export function StudioDialogsView({
	management,
	managementError,
	onConfirmManagement,
	onCloseManagement,
	publishCheck,
	hasPublishedVersion,
	onConfirmPublish,
	onClosePublish,
}: Props) {
	const archive = management === 'archive';
	return (
		<>
			{management && (
				<ConfirmDialog
					open
					tone="danger"
					title={archive ? M.management.archiveTitle : M.management.discardTitle}
					message={archive ? M.management.archiveMessage : M.management.discardMessage}
					confirmText={
						archive ? M.management.archiveConfirm : M.management.discardConfirm
					}
					errorMessage={managementError}
					onConfirm={onConfirmManagement}
					onOpenChange={(open) => {
						if (!open) onCloseManagement();
					}}
				/>
			)}
			{publishCheck && (
				<ConfirmDialog
					open
					title={
						hasPublishedVersion
							? M.publishDialog.titleChanges
							: M.publishDialog.titleFirst
					}
					message={publishSummary(publishCheck, hasPublishedVersion)}
					confirmText={M.publishDialog.confirm}
					onOpenChange={(open) => {
						if (!open) onClosePublish();
					}}
					onConfirm={onConfirmPublish}
				/>
			)}
		</>
	);
}
