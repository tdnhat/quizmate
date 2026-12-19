import { Users } from '@/shared/icons';
import { Badge } from '@/shared/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/shared/ui/card';
import { QUIZ_SESSIONS_MESSAGES } from '../configurations/messages.const';
import type { LiveParticipant } from '../utils/live-participants.utility';

const M = QUIZ_SESSIONS_MESSAGES.host;

export interface HostParticipantsViewProps {
	participants: LiveParticipant[];
	isEnded?: boolean;
}

export function HostParticipantsView({ participants, isEnded = false }: HostParticipantsViewProps) {
	return (
		<Card className="border-border-default bg-surface">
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
			<CardContent>
				{participants.length === 0 ? (
					<p className="text-sm text-text-muted">
						{isEnded ? M.noParticipantsEnded : M.noParticipantsYet}
					</p>
				) : (
					<div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
						{participants.map((participant) => (
							<div
								key={participant.participantId}
								className="flex items-center justify-between rounded-md border border-border-subtle px-3 py-2 text-sm"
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
