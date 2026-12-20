import { cn } from '@/lib/cn';
import { Checkbox } from '@/shared/ui/checkbox';
import { Radio, RadioGroup } from '@/shared/ui/radio';
import { ANSWER_INPUT_MESSAGES as M } from '../configurations/messages.const';
import { formatAnswerText, pickChoice } from '../utils/answer-input.utility';
import { AnswerInputView, type AnswerInputViewProps } from './answer-input.view';

export function AttemptAnswerView(props: AnswerInputViewProps & { shortcuts: boolean }) {
	const { question, value, disabled, onChange, shortcuts } = props;
	const multiple = question.questionType === 'MultipleChoice';
	if (
		!multiple &&
		question.questionType !== 'SingleChoice' &&
		question.questionType !== 'TrueFalse'
	)
		return <AnswerInputView {...props} />;
	const selected = value?.kind === 'choice' ? value.answerIds : [];
	const label = M.questionTypeLabel[question.questionType];
	const choices = question.answers.map((answer, index) => {
		const checked = selected.includes(answer.id);
		const answerText = formatAnswerText(question.questionType, answer.text);
		return (
			<label
				key={answer.id}
				data-attempt-choice={answer.id}
				onFocus={(event) => event.currentTarget.scrollIntoView?.({ block: 'nearest' })}
				className={cn(
					'flex min-h-14 scroll-my-2 items-center gap-3 rounded-control border-2 px-4 py-3 focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-focus-ring motion-safe:transition',
					disabled
						? 'cursor-not-allowed'
						: 'tactile cursor-pointer hover:border-brand-default hover:bg-brand-subtle',
					checked
						? 'border-brand-default bg-brand-subtle font-semibold text-brand-on-subtle'
						: 'border-border-default bg-surface text-text-primary',
				)}
			>
				{multiple ? (
					<Checkbox
						checked={checked}
						disabled={disabled}
						aria-label={answerText}
						onCheckedChange={() =>
							onChange(pickChoice(question.questionType, value, answer.id))
						}
					/>
				) : (
					<Radio value={String(answer.id)} aria-label={answerText} />
				)}
				<span className="min-w-0 flex-1 wrap-anywhere">{answerText}</span>
				{shortcuts && index < 6 && (
					<kbd
						aria-hidden="true"
						className="hidden min-w-7 rounded border border-border-default bg-surface py-0.5 text-center text-sm font-medium text-text-secondary sm:block"
					>
						{String.fromCharCode(65 + index)}
					</kbd>
				)}
			</label>
		);
	});
	return (
		<fieldset className="min-w-0 space-y-2.5">
			<legend className="mb-3 text-sm text-text-secondary">{label}</legend>
			{multiple ? (
				choices
			) : (
				<RadioGroup
					className="space-y-2.5"
					aria-label={label}
					name={'question-' + question.id}
					disabled={disabled}
					value={selected.length ? String(selected[0]) : null}
					onValueChange={(id) => {
						if (id !== null)
							onChange(pickChoice(question.questionType, value, Number(id)));
					}}
				>
					{choices}
				</RadioGroup>
			)}
		</fieldset>
	);
}
