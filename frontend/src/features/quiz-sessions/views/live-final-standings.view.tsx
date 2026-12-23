import { Kiu } from '@/shared/brand/kiu';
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
				<Kiu pose={11} className="mx-auto mb-2 w-24" />
				<CardTitle className="text-xl text-text-primary">
					{QUIZ_SESSIONS_MESSAGES.participate.endedTitle}
				</CardTitle>
			</CardHeader>
			<CardContent className="divide-y divide-border-default">
				{(results ?? []).map((entry) => (
					<div
						key={entry.participantId}
						className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm wrap-anywhere"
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
