import { useState } from 'react';
import { Button } from '@/shared/ui/button';
import { QuestionContent } from '@/shared/ui/question-content';
import { LANDING_MESSAGES as M } from '../configurations/messages.const';

export default function LiveSessionPreview() {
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
					<Button
						type="button"
						key={option}
						variant={answer === i ? 'default' : 'outline'}
						aria-pressed={answer === i}
						className="min-h-11"
						onClick={() => setAnswer(i)}
					>
						{option}
					</Button>
				))}
			</div>
			<p role="status" className="min-h-5 text-sm text-text-subtle">
				{answer === undefined ? null : answer === 0 ? M.correct : M.wrong}
			</p>
		</fieldset>
	);
}
