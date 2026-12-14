import { getApiErrorMessage } from '@/shared/api/api-error';
import { ConfirmDialog } from '@/shared/ui/confirm-dialog';
import { LEVEL_MESSAGES as M } from '../configurations/messages.const';

type Props = {
	name: string;
	error: unknown;
	onClose: () => void;
	onConfirm: () => Promise<unknown>;
};

export function DeactivateDialog({ name, error, onClose, onConfirm }: Props) {
	return (
		<ConfirmDialog
			open
			tone="danger"
			title={M.deactivateTitle(name)}
			message={M.deactivateBody}
			confirmText={M.deactivate}
			errorMessage={error ? getApiErrorMessage(error) : undefined}
			onOpenChange={(open) => {
				if (!open) onClose();
			}}
			onConfirm={async () => {
				await onConfirm();
			}}
		/>
	);
}
