import { cn } from '@/lib/cn';
import { Checkbox } from '@/shared/ui/checkbox';
import { Radio, RadioGroup } from '@/shared/ui/radio';
import { ANSWER_INPUT_MESSAGES as M } from '../configurations/messages.const';
import { formatAnswerText, pickChoice } from '../utils/answer-input.utility';
import { AnswerInputBody, type AnswerInputViewProps } from './answer-input.view';

export function AttemptAnswerView(props: AnswerInputViewProps & { shortcuts: boolean }) {
	const { question, value, disabled, onChange, shortcuts } = props;
	const multiple = question.questionType === 'MultipleChoice';
	if (
		!multiple &&
		question.questionType !== 'SingleChoice' &&
		question.questionType !== 'TrueFalse'
	)
		return <AnswerInputBody {...props} />;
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
					'flex min-h-16 min-w-0 scroll-my-2 items-center gap-3 rounded-control border-2 px-4 py-3 focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-focus-ring motion-safe:transition',
					disabled
						? 'cursor-not-allowed'
						: 'cursor-pointer hover:border-brand-default hover:bg-brand-subtle',
					checked
						? 'border-brand-default bg-brand-subtle/40 font-semibold text-brand-on-subtle'
						: 'border-border-control bg-surface text-text-primary',
				)}
			>
				<span
					aria-hidden="true"
					className={cn(
						'inline-grid size-9 shrink-0 place-items-center rounded-full font-bold',
						checked
							? 'bg-brand-default text-text-on-brand'
							: 'bg-surface-muted text-text-secondary',
					)}
				>
					{shortcuts && index < 6 ? (
						<kbd>{String.fromCharCode(65 + index)}</kbd>
					) : index < 26 ? (
						String.fromCharCode(65 + index)
					) : (
						index + 1
					)}
				</span>
				<span className="min-w-0 flex-1 wrap-anywhere">{answerText}</span>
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
			</label>
		);
	});
	return (
		<fieldset className="min-w-0">
			<legend className="sr-only">{label}</legend>
			{multiple ? (
				<div className="grid gap-3 sm:max-lg:grid-cols-2">{choices}</div>
			) : (
				<RadioGroup
					className="grid gap-3 sm:max-lg:grid-cols-2"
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
