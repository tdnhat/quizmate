import { Trophy } from '@/shared/icons';
import { Badge } from '@/shared/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/shared/ui/card';
import { QUIZ_SESSIONS_MESSAGES } from '../configurations/messages.const';
import type { QuizSessionParticipantResultResponse } from '../models/response/quiz-session.response';

export interface LiveFinalStandingsViewProps {
	/** Null while the standings load. */
	results: QuizSessionParticipantResultResponse[] | null;
}

/** The participant's end screen, in the order the server ranked them. */
export function LiveFinalStandingsView({ results }: LiveFinalStandingsViewProps) {
	return (
		<Card className="border-border-default bg-surface">
			<CardHeader className="text-center">
				<Trophy className="mx-auto mb-2 h-10 w-10 text-warning" aria-hidden="true" />
				<CardTitle className="text-xl text-text-primary">
					{QUIZ_SESSIONS_MESSAGES.participate.endedTitle}
				</CardTitle>
			</CardHeader>
			<CardContent className="space-y-3">
				{(results ?? []).map((entry) => (
					<div
						key={entry.participantId}
						className="flex items-center justify-between rounded-lg border border-border-subtle px-3 py-2 text-sm"
					>
						<span className="font-medium text-text-primary">
							#{entry.rank} {entry.username}
						</span>
						<Badge variant="secondary">
							{QUIZ_SESSIONS_MESSAGES.host.scoreLabel(entry.score)}
						</Badge>
					</div>
				))}
			</CardContent>
		</Card>
	);
}
