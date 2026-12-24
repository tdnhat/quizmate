import { useState } from 'react';
import { Clock } from '@/shared/icons';
import { AnswerOption } from '@/shared/ui/answer-option';
import { AnswerFeedbackBanner } from '@/shared/ui/answer-feedback';
import { QuestionContent } from '@/shared/ui/question-content';
import { LANDING_MESSAGES as M } from '../configurations/messages.const';

const OPTION_LETTERS = ['A', 'B', 'C', 'D'] as const;

export function LiveSessionPreview() {
	const [answer, setAnswer] = useState(0);
	return (
		<fieldset className="min-w-0 space-y-4">
			<legend className="sr-only">{M.tryQuestion}</legend>
			<div className="flex items-start justify-between gap-3">
				<div className="min-w-0 text-lg font-semibold">
					<QuestionContent
						question={{ text: M.previewQuestionText, contentFormat: 'PlainText' }}
					/>
				</div>
				<span
					aria-hidden="true"
					className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-border-default bg-surface-subtle px-2.5 py-1 font-mono text-xs font-semibold tabular-nums text-text-subtle"
				>
					<Clock className="size-3.5 text-brand-default" aria-hidden="true" />
					00:45
				</span>
			</div>
			<div className="grid grid-cols-2 gap-2">
				{M.previewOptions.map((option, i) => (
					<AnswerOption
						key={option}
						text={option}
						letter={OPTION_LETTERS[i]}
						compact
						selected={answer === i}
						onSelect={() => setAnswer(i)}
					/>
				))}
			</div>
			<div className="min-h-10 overflow-hidden rounded-control [&>div]:rounded-control">
				<AnswerFeedbackBanner
					verdict={answer === 0 ? 'correct' : 'wrong'}
					title={answer === 0 ? M.correct : M.wrong}
				/>
			</div>
		</fieldset>
	);
}
