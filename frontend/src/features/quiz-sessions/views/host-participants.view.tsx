import { useState } from 'react';
import { localize } from '@/lib/language';
import { Users } from '@/shared/icons';
import { Badge } from '@/shared/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/shared/ui/card';
import { QUIZ_SESSIONS_MESSAGES } from '../configurations/messages.const';
import type { LiveParticipant } from '../utils/live-participants.utility';

const M = QUIZ_SESSIONS_MESSAGES.host;
const MAX_VISIBLE_LOBBY_CHIPS = 24;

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
	const [showAll, setShowAll] = useState(false);
	const hiddenCount =
		lobby && !showAll ? Math.max(0, participants.length - MAX_VISIBLE_LOBBY_CHIPS) : 0;
	const visibleLobbyParticipants =
		hiddenCount > 0 ? participants.slice(0, MAX_VISIBLE_LOBBY_CHIPS) : participants;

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
						{visibleLobbyParticipants.map((p) => (
							<li
								key={p.participantId}
								className="rounded-full border border-border-subtle bg-surface-default px-4 py-2 text-sm font-medium wrap-anywhere"
							>
								{p.username}
							</li>
						))}
						{hiddenCount > 0 && (
							<li>
								<button
									type="button"
									aria-expanded={false}
									onClick={() => setShowAll(true)}
									className="rounded-full border border-brand-border bg-brand-subtle px-4 py-2 text-sm font-semibold text-brand-on-subtle hover:bg-brand-muted"
								>
									+{hiddenCount} {localize('more', 'người khác')}
								</button>
							</li>
						)}
						{showAll && participants.length > MAX_VISIBLE_LOBBY_CHIPS && (
							<li>
								<button
									type="button"
									aria-expanded={true}
									onClick={() => setShowAll(false)}
									className="rounded-full border border-border-subtle bg-surface-subtle px-4 py-2 text-sm font-medium text-text-secondary hover:bg-surface-muted"
								>
									{localize('Show less', 'Thu gọn')}
								</button>
							</li>
						)}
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
