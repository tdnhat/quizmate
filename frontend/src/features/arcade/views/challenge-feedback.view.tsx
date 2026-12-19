import { forwardRef } from 'react';
import { AnswerFeedbackBanner } from '@/shared/ui/answer-feedback';
import { ARCADE_MESSAGES as M } from '../configurations/messages.const';
import { describe, type Challenge } from '../models/challenge.model';
import type { ArcadeFeedbackResponse } from '../models/response/arcade.response';

interface Props {
	challenge: Challenge;
	feedback: ArcadeFeedbackResponse;
}

export const ChallengeFeedback = forwardRef<HTMLDivElement, Props>(function ChallengeFeedback(
	{ challenge, feedback },
	ref,
) {
	const { correct } = feedback;
	return (
		// Scroll margins keep the panel clear of the sticky header and action bar.
		<div ref={ref} tabIndex={-1} className="scroll-mt-28 scroll-mb-28 outline-none">
			<AnswerFeedbackBanner
				heading
				verdict={correct ? 'correct' : 'wrong'}
				title={correct ? M.correct : M.incorrect}
			>
				{!correct && (
					<p>
						{M.correctAnswer} ·{' '}
						<strong>{describe(challenge, feedback.solution)}</strong>
					</p>
				)}
				<p className="leading-relaxed">{feedback.explanation}</p>
				{!correct && <p className="type-small">{M.savedForReview}</p>}
			</AnswerFeedbackBanner>
		</div>
	);
});
