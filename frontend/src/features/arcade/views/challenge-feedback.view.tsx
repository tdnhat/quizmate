import { forwardRef, type ReactNode } from 'react';
import { CheckCircle2, XCircle } from '@/shared/icons';
import { cn } from '@/lib/cn';
import { ARCADE_MESSAGES as M } from '../configurations/messages.const';
import { describe, type Challenge } from '../models/challenge.model';
import type { ArcadeFeedbackResponse } from '../models/response/arcade.response';

interface Props {
	challenge: Challenge;
	feedback: ArcadeFeedbackResponse;
	children?: ReactNode;
}

export const ChallengeFeedback = forwardRef<HTMLDivElement, Props>(function ChallengeFeedback(
	{ challenge, feedback, children },
	ref,
) {
	const { correct } = feedback;
	return (
		<div ref={ref} tabIndex={-1} className="space-y-4 outline-none">
			<section
				className={cn(
					'space-y-2 rounded-container border p-4',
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
				<p>{feedback.explanation}</p>
				{!correct && <p className="type-small">{M.savedForReview}</p>}
			</section>
			{children && (
				<footer className="flex flex-wrap justify-end gap-2 pb-4">{children}</footer>
			)}
		</div>
	);
});
