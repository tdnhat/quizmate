import { Play } from '@/shared/icons';
import { Button } from '@/shared/ui/button';
import { QUIZ_SESSIONS_MESSAGES } from '../configurations/messages.const';

const M = QUIZ_SESSIONS_MESSAGES.host;
const START_HINT_ID = 'host-start-hint';

export interface HostLobbyActionsViewProps {
	canStart: boolean;
	isBusy: boolean;
	onStart: () => void;
}

export function HostLobbyActionsView({ canStart, isBusy, onStart }: HostLobbyActionsViewProps) {
	return (
		<div className="host-lobby-actions flex flex-wrap items-center justify-end gap-2 max-sm:fixed max-sm:inset-x-0 max-sm:bottom-0 max-sm:z-10 max-sm:border-t max-sm:border-border-default max-sm:bg-surface max-sm:p-4 max-sm:pb-[max(1rem,env(safe-area-inset-bottom))]">
			{!canStart && (
				<p
					id={START_HINT_ID}
					className="text-center text-sm font-medium text-text-primary sm:w-auto"
				>
					{M.startNeedsParticipants}
				</p>
			)}
			<Button
				type="button"
				disabled={isBusy || !canStart}
				aria-describedby={canStart ? undefined : START_HINT_ID}
				onClick={onStart}
				className="min-h-12 w-full sm:w-auto sm:min-w-44"
			>
				<Play className="mr-1.5 h-4 w-4" aria-hidden="true" />
				{M.startSessionButton}
			</Button>
		</div>
	);
}
