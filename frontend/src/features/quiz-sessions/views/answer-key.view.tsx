import { CheckCircle2 } from '@/shared/icons';
import { QUIZ_SESSIONS_MESSAGES } from '../configurations/messages.const';
import type { QuizSessionAnswerKeyResponse } from '../models/response/quiz-session.response';

export interface AnswerKeyViewProps {
	answerKey: QuizSessionAnswerKeyResponse;
}

/** The right answer, shown to a participant who missed it once time is up. */
export function AnswerKeyView({ answerKey }: AnswerKeyViewProps) {
	if (answerKey.correctAnswers.length === 0) return null;
	return (
		<div
			role="status"
			className="space-y-1 rounded-lg border border-success bg-success-subtle p-3 text-sm text-success-foreground"
		>
			<p className="flex items-center gap-2 font-medium">
				<CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
				{QUIZ_SESSIONS_MESSAGES.participate.correctAnswerLabel(
					answerKey.correctAnswers.length,
				)}
			</p>
			<ul className="space-y-0.5 pl-6">
				{answerKey.correctAnswers.map((text, index) => (
					<li key={`${index}-${text}`} className="font-semibold">
						{text}
					</li>
				))}
			</ul>
			{answerKey.explanation && (
				<p className="pl-6 text-xs text-text-secondary">{answerKey.explanation}</p>
			)}
		</div>
	);
}
