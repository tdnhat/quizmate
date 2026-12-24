import { cn } from '@/lib/cn';
import { Trophy } from '@/shared/icons';
import { Badge } from '@/shared/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/shared/ui/card';
import { QUIZ_SESSIONS_MESSAGES } from '../configurations/messages.const';
import type { QuizSessionParticipantResultResponse } from '../models/response/quiz-session.response';

export interface FinalStandingsViewProps {
	participants: QuizSessionParticipantResultResponse[];
}

/** Every participant by rank, for the host's session report. */
export function FinalStandingsView({ participants }: FinalStandingsViewProps) {
	const ranked = [...participants].sort((a, b) => a.rank - b.rank);
	return (
		<Card className="border-border-default bg-surface">
			<CardHeader className="pb-3">
				<CardTitle className="flex items-center gap-2 text-base text-text-primary">
					<Trophy className="h-4 w-4 text-warning" aria-hidden="true" />
					{QUIZ_SESSIONS_MESSAGES.report.standingsTitle}
				</CardTitle>
			</CardHeader>
			<CardContent>
				{ranked.length === 0 ? (
					<p className="text-sm text-text-secondary">
						{QUIZ_SESSIONS_MESSAGES.report.noStandings}
					</p>
				) : (
					<ol className="divide-y divide-border-default">
						{ranked.map((entry) => (
							<li
								key={entry.participantId}
								className="flex items-center justify-between gap-3 py-3 text-sm"
							>
								<span className="flex min-w-0 items-center gap-2">
									<span className="w-8 shrink-0 font-semibold tabular-nums text-text-secondary">
										{QUIZ_SESSIONS_MESSAGES.report.rankLabel(entry.rank)}
									</span>
									<span className="truncate font-medium text-text-primary">
										{entry.username}
									</span>
									{entry.isGuest && (
										<Badge variant="outline" className="shrink-0">
											{QUIZ_SESSIONS_MESSAGES.report.guestBadge}
										</Badge>
									)}
								</span>
								<Badge
									variant="secondary"
									className={cn(
										'shrink-0 font-mono tabular-nums',
										entry.rank === 1 &&
											'bg-success-subtle font-bold text-success-foreground',
									)}
								>
									{QUIZ_SESSIONS_MESSAGES.host.scoreLabel(entry.score)}
								</Badge>
							</li>
						))}
					</ol>
				)}
			</CardContent>
		</Card>
	);
}
