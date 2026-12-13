import { getApiErrorMessage, isApiError } from '@/shared/api/api-error';
import { ConfirmDialog } from '@/shared/ui/confirm-dialog';
import { CLASSROOM_MESSAGES as M } from '../configurations/messages.const';
import { type RoomAction, useRoomAction } from '../hooks/classrooms.queries';

export interface Confirmation {
	action: RoomAction;
	name: string;
	target?: number;
}
export function RoomConfirmation({
	id,
	request,
	close,
	depart,
}: {
	id: number;
	request: Confirmation;
	close: () => void;
	depart: () => void;
}) {
	const { action, name, target } = request;
	const mutation = useRoomAction(id, action);
	const hint = {
		archive: M.archiveWarning,
		regenerate: M.replaceWarning,
		remove: M.removeWarning,
		deleteRoom: M.undo,
		removeGroup: M.undo,
		leave: M.leaveWarning,
		restore: M.restore,
		withdraw: M.undo,
	}[action];
	const error = mutation.error;
	const errorMessage = error
		? action === 'removeGroup' && isApiError(error) && error.status === 409
			? M.groupConflict
			: getApiErrorMessage(error)
		: undefined;
	return (
		<ConfirmDialog
			open
			title={M.titleFor(M[action], name)}
			message={hint}
			errorMessage={errorMessage}
			typedConfirmation={
				action === 'deleteRoom' ? { label: M.typeName(name), expected: name } : undefined
			}
			confirmText={M[action]}
			tone={action === 'restore' ? 'default' : 'danger'}
			onOpenChange={(o) => {
				if (!o) close();
			}}
			onConfirm={async () => {
				await mutation.mutateAsync(target ?? id);
				if (action === 'leave' || action === 'deleteRoom' || action === 'withdraw')
					depart();
			}}
		/>
	);
}
