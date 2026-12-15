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

/** Sticky on tall screens so Start stays in reach under a long participant list. */
export function HostLobbyActionsView({ canStart, isBusy, onStart }: HostLobbyActionsViewProps) {
	return (
		<div className="host-lobby-actions min-h-16 [@media(min-height:32rem)]:sticky bottom-0 z-10 flex flex-wrap items-center justify-end gap-3 border-t border-border-default bg-surface p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
			{!canStart && (
				<p
					id={START_HINT_ID}
					className="w-full text-center font-medium text-text-primary sm:w-auto"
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
