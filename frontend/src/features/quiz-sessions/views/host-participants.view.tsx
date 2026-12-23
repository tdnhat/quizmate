import { Users } from '@/shared/icons';
import { Badge } from '@/shared/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/shared/ui/card';
import { QUIZ_SESSIONS_MESSAGES } from '../configurations/messages.const';
import type { LiveParticipant } from '../utils/live-participants.utility';

const M = QUIZ_SESSIONS_MESSAGES.host;

export interface HostParticipantsViewProps {
	participants: LiveParticipant[];
	labelledBySummary?: boolean;
	lobby?: boolean;
	isEnded?: boolean;
}

export function HostParticipantsView({
	participants,
	lobby,
	labelledBySummary,
	isEnded = false,
}: HostParticipantsViewProps) {
	return (
		<Card className="@container min-w-0 border-border-default bg-surface">
			{!labelledBySummary && (
				<CardHeader>
					<CardTitle
						aria-live="polite"
						aria-atomic="true"
						className="flex items-center gap-2 text-lg text-text-primary"
					>
						<Users className="h-4 w-4 text-brand" aria-hidden="true" />
						{M.participantsTitle(participants.length)}
					</CardTitle>
				</CardHeader>
			)}
			<CardContent>
				{participants.length === 0 ? (
					<p className="text-sm text-text-muted">
						{isEnded ? M.noParticipantsEnded : M.noParticipantsYet}
					</p>
				) : lobby ? (
					<ul className="flex flex-wrap gap-2">
						{participants.map((p) => (
							<li
								key={p.participantId}
								className="rounded-full bg-surface-subtle px-4 py-2 text-sm font-medium wrap-anywhere"
							>
								{p.username}
							</li>
						))}
					</ul>
				) : (
					<div className="grid grid-cols-1 gap-x-6 @xl:grid-cols-2 @4xl:grid-cols-3">
						{participants.map((participant) => (
							<div
								key={participant.participantId}
								className="flex min-w-0 items-center justify-between gap-3 border-b border-border-default py-3 text-sm"
							>
								<span className="truncate font-medium text-text-primary">
									{participant.username}
								</span>
								<Badge variant="secondary">{M.scoreLabel(participant.score)}</Badge>
							</div>
						))}
					</div>
				)}
			</CardContent>
		</Card>
	);
}
