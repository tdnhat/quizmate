import { AnswerFeedbackBanner } from '@/shared/ui/answer-feedback';
import { QUIZ_SESSIONS_MESSAGES } from '../configurations/messages.const';
import type { AnswerFeedback } from '../hooks/use-participate-session';

const M = QUIZ_SESSIONS_MESSAGES.participate;

export interface AnswerFeedbackViewProps {
	feedback: AnswerFeedback;
	isTimeUp: boolean;
}

/** The result of a submitted answer: correct, partly correct or incorrect, with the points. */
export function AnswerFeedbackView({ feedback, isTimeUp }: AnswerFeedbackViewProps) {
	const isPartial = !feedback.isCorrect && (feedback.basePoints > 0 || feedback.points > 0);
	return (
		<AnswerFeedbackBanner
			verdict={feedback.isCorrect ? 'correct' : isPartial ? 'partial' : 'wrong'}
			title={feedback.isCorrect
				? M.correctFeedback(feedback.points)
				: isPartial
					? M.partialFeedback(feedback.points)
					: M.incorrectFeedback}
		>
			{!feedback.isCorrect && !isTimeUp && (
				<span className="block text-xs font-normal">{M.answerAfterTimeUp}</span>
			)}
			{feedback.timeBonus > 0 && (
				<span className="block text-xs font-normal">
					{M.pointsBreakdown(feedback.basePoints, feedback.timeBonus)}
				</span>
			)}
		</AnswerFeedbackBanner>
	);
}
