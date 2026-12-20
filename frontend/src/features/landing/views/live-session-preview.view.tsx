import { useState } from 'react';
import { AnswerOption } from '@/shared/ui/answer-option';
import { AnswerFeedbackBanner } from '@/shared/ui/answer-feedback';
import { QuestionContent } from '@/shared/ui/question-content';
import { LANDING_MESSAGES as M } from '../configurations/messages.const';

export function LiveSessionPreview() {
	const [answer, setAnswer] = useState<number>();
	return (
		<fieldset className="min-w-0 space-y-4">
			<legend className="text-sm font-semibold text-brand-default">{M.tryQuestion}</legend>
			<div className="text-lg font-semibold">
				<QuestionContent
					question={{ text: M.previewQuestionText, contentFormat: 'PlainText' }}
				/>
			</div>
			<div className="grid grid-cols-2 gap-2">
				{M.previewOptions.map((option, i) => (
					<AnswerOption
						key={option}
						text={option}
						compact
						selected={answer === i}
						onSelect={() => setAnswer(i)}
					/>
				))}
			</div>
			<div className="min-h-16">
				{answer !== undefined && (
					<AnswerFeedbackBanner
						verdict={answer === 0 ? 'correct' : 'wrong'}
						title={answer === 0 ? M.correct : M.wrong}
					/>
				)}
			</div>
		</fieldset>
	);
}
