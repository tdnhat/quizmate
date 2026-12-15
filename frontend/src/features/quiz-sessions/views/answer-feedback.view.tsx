import { cn } from '@/lib/cn';
import { CheckCircle2, XCircle } from '@/shared/icons';
import { QUIZ_SESSIONS_MESSAGES } from '../configurations/messages.const';
import type { AnswerFeedback } from '../hooks/use-participate-session';

const M = QUIZ_SESSIONS_MESSAGES.participate;

export interface AnswerFeedbackViewProps {
	feedback: AnswerFeedback;
	isTimeUp: boolean;
}

/** The result of a submitted answer: correct, partly correct or incorrect, with the points. */
export function AnswerFeedbackView({ feedback, isTimeUp }: AnswerFeedbackViewProps) {
	const isPartial = !feedback.isCorrect && feedback.basePoints > 0;
	return (
		<div
			className={cn(
				'flex items-center gap-2 rounded-lg border p-3 text-sm font-medium',
				feedback.isCorrect
					? 'border-success bg-success-subtle text-success-foreground'
					: isPartial
						? 'border-warning bg-warning-subtle text-warning-foreground'
						: 'border-danger bg-danger-subtle text-danger-foreground',
			)}
		>
			{feedback.isCorrect ? (
				<CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
			) : (
				<XCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
			)}
			<span>
				{feedback.isCorrect
					? M.correctFeedback(feedback.points)
					: isPartial
						? M.partialFeedback(feedback.points)
						: M.incorrectFeedback}
				{!feedback.isCorrect && !isTimeUp && (
					<span className="block text-xs font-normal">{M.answerAfterTimeUp}</span>
				)}
				{feedback.timeBonus > 0 && (
					<span className="block text-xs font-normal">
						{M.pointsBreakdown(feedback.basePoints, feedback.timeBonus)}
					</span>
				)}
			</span>
		</div>
	);
}
