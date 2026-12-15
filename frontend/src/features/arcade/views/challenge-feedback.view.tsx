import { forwardRef } from 'react';
import { CheckCircle2, XCircle } from '@/shared/icons';
import { cn } from '@/lib/cn';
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
			<section
				className={cn(
					'space-y-2 rounded-container border border-l-4 p-4 wrap-anywhere',
					correct
						? 'border-success-default bg-success-subtle'
						: 'border-danger-default bg-danger-subtle',
				)}
			>
				<h2
					className={cn(
						'type-h3 flex items-center gap-2',
						correct ? 'text-success-default' : 'text-danger-default',
					)}
				>
					{correct ? (
						<CheckCircle2 aria-hidden="true" className="size-5" />
					) : (
						<XCircle aria-hidden="true" className="size-5" />
					)}
					{correct ? M.correct : M.incorrect}
				</h2>
				{!correct && (
					<p>
						{M.correctAnswer} ·{' '}
						<strong>{describe(challenge, feedback.solution)}</strong>
					</p>
				)}
				<p className="leading-relaxed">{feedback.explanation}</p>
				{!correct && <p className="type-small">{M.savedForReview}</p>}
			</section>
		</div>
	);
});
