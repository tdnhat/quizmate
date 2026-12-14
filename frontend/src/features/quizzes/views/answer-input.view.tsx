import { UI_MESSAGES } from '@/shared/ui/ui-messages.const';
import { IconButton } from '@/shared/ui/icon-button';
import { cn } from '@/lib/cn';
import { ArrowDown, ArrowUp, Check } from '@/shared/icons';
import { ActionButton, Button } from '@/shared/ui/button';
import { Input } from '@/shared/ui/input';
import { Label } from '@/shared/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/shared/ui/select';
import { ANSWER_INPUT_MESSAGES } from '../configurations/messages.const';
import type { AnswerableQuestion, AnswerValue } from '../models/view/answer-input.model';
import { moveOrderingItem, pickChoice } from '../utils/answer-input.utility';

export interface AnswerInputViewProps {
	question: AnswerableQuestion;
	value: AnswerValue | undefined;
	onChange: (value: AnswerValue) => void;
	disabled?: boolean;
	liveTiles?: boolean;
	/** Called when Enter is pressed in a text answer; leave out where Enter should do nothing. */
	onSubmit?: () => void;
}

/** One input per backend question type; used by solo attempts and live sessions. */
export function AnswerInputView({
	question,
	value,
	onChange,
	disabled = false,
	liveTiles = false,
	onSubmit,
}: AnswerInputViewProps) {
	const typeLabel = ANSWER_INPUT_MESSAGES.questionTypeLabel[question.questionType];
	return (
		<div className="space-y-3">
			{typeLabel && <p className="text-xs font-medium text-text-muted">{typeLabel}</p>}
			<AnswerInputBody
				liveTiles={liveTiles}
				question={question}
				value={value}
				onChange={onChange}
				disabled={disabled}
				onSubmit={onSubmit}
			/>
		</div>
	);
}

function AnswerInputBody({
	question,
	value,
	onChange,
	disabled = false,
	liveTiles = false,
	onSubmit,
}: AnswerInputViewProps) {
	switch (question.questionType) {
		case 'SingleChoice':
		case 'TrueFalse':
		case 'MultipleChoice': {
			const selected = value?.kind === 'choice' ? value.answerIds : [];
			return (
				<div className={liveTiles ? 'grid grid-cols-2 gap-2.5' : 'space-y-2.5'}>
					{question.answers.map((answer) => {
						const isSelected = selected.includes(answer.id);
						return (
							<ActionButton
								key={answer.id}
								type="button"
								aria-pressed={isSelected}
								disabled={disabled}
								onClick={() =>
									onChange(pickChoice(question.questionType, value, answer.id))
								}
								className={cn(
									'flex min-h-11 w-full cursor-pointer items-center gap-3 rounded-md border px-3 py-2.5 text-left text-sm motion-safe:transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:cursor-not-allowed disabled:opacity-60',
									liveTiles && 'min-h-16 min-w-0 gap-2 px-2.5',
									isSelected
										? 'border-brand bg-brand-subtle font-medium text-brand-hover'
										: 'border-border-default bg-surface text-text-primary hover:bg-surface-subtle',
								)}
							>
								<span
									aria-hidden="true"
									className={cn(
										'grid size-5 shrink-0 place-items-center border',
										question.questionType === 'MultipleChoice'
											? 'rounded-sm'
											: 'rounded-full',
										isSelected
											? 'border-brand bg-brand text-brand-foreground'
											: 'border-input',
									)}
								>
									{isSelected && <Check className="size-3.5" />}
								</span>
								<span className="min-w-0 [overflow-wrap:anywhere]">
									{answer.text}
								</span>
							</ActionButton>
						);
					})}
				</div>
			);
		}

		case 'FillInTheBlank': {
			const id = `answer-text-${question.id}`;
			return (
				<div className="space-y-1.5">
					<Label htmlFor={id}>{ANSWER_INPUT_MESSAGES.textAnswerLabel}</Label>
					<Input
						id={id}
						value={value?.kind === 'text' ? value.text : ''}
						placeholder={ANSWER_INPUT_MESSAGES.textAnswerPlaceholder}
						disabled={disabled}
						autoComplete="off"
						onChange={(event) => onChange({ kind: 'text', text: event.target.value })}
						onKeyDown={(event) => {
							// Skip Enter while an IME is composing (Vietnamese, Japanese input).
							if (
								event.key !== 'Enter' ||
								event.nativeEvent.isComposing ||
								!onSubmit
							) {
								return;
							}
							event.preventDefault();
							onSubmit();
						}}
					/>
				</div>
			);
		}

		case 'Matching': {
			const matches = value?.kind === 'matching' ? value.matches : {};
			return (
				<div className="space-y-2.5">
					{question.answers.map((answer) => {
						const id = `answer-match-${question.id}-${answer.id}`;
						return (
							<div
								key={answer.id}
								className="grid grid-cols-1 items-center gap-2 rounded-lg border border-border-default bg-surface px-4 py-3 sm:grid-cols-2"
							>
								<Label htmlFor={id} className="text-sm text-text-primary">
									{answer.text}
								</Label>
								<Select
									value={matches[answer.id] ?? undefined}
									onValueChange={(matched) =>
										onChange({
											kind: 'matching',
											matches: { ...matches, [answer.id]: matched },
										})
									}
									disabled={disabled}
								>
									<SelectTrigger
										id={id}
										aria-label={ANSWER_INPUT_MESSAGES.matchLabel(answer.text)}
									>
										<SelectValue
											placeholder={ANSWER_INPUT_MESSAGES.matchPlaceholder}
										/>
									</SelectTrigger>
									<SelectContent>
										{question.matchOptions.map((option) => (
											<SelectItem key={option} value={option}>
												{option}
											</SelectItem>
										))}
									</SelectContent>
								</Select>
							</div>
						);
					})}
				</div>
			);
		}

		case 'Ordering': {
			const byId = new Map(question.answers.map((answer) => [answer.id, answer]));
			const isSet = value?.kind === 'ordering';
			const order = isSet ? value.answerIds : question.answers.map((answer) => answer.id);
			return (
				<div className="space-y-2.5">
					<ol className="space-y-2">
						{order.map((answerId, index) => {
							const text = byId.get(answerId)?.text ?? '';
							return (
								<li
									key={answerId}
									className="flex items-center gap-2 rounded-lg border border-border-default bg-surface px-3 py-2 text-sm text-text-primary"
								>
									<span className="w-6 font-mono text-xs text-text-muted">
										{index + 1}.
									</span>
									<span className="flex-1">{text}</span>
									<IconButton
										type="button"
										className="md:size-8"
										disabled={disabled || index === 0}
										disabledReason={disabled ? undefined : UI_MESSAGES.firstItem}
										label={ANSWER_INPUT_MESSAGES.moveUp(text)}
										onClick={() =>
											onChange({
												kind: 'ordering',
												answerIds: moveOrderingItem(order, index, -1),
											})
										}
									>
										<ArrowUp className="h-4 w-4" aria-hidden="true" />
									</IconButton>
									<IconButton
										type="button"
										className="md:size-8"
										disabled={disabled || index === order.length - 1}
										disabledReason={disabled ? undefined : UI_MESSAGES.lastItem}
										label={ANSWER_INPUT_MESSAGES.moveDown(text)}
										onClick={() =>
											onChange({
												kind: 'ordering',
												answerIds: moveOrderingItem(order, index, 1),
											})
										}
									>
										<ArrowDown className="h-4 w-4" aria-hidden="true" />
									</IconButton>
								</li>
							);
						})}
					</ol>
					{isSet ? (
						<p className="text-xs text-text-muted">
							{ANSWER_INPUT_MESSAGES.orderSaved}
						</p>
					) : (
						<Button
							type="button"
							variant="outline"
							size="sm"
							disabled={disabled}
							onClick={() => onChange({ kind: 'ordering', answerIds: order })}
						>
							{ANSWER_INPUT_MESSAGES.keepOrderButton}
						</Button>
					)}
				</div>
			);
		}

		default:
			return (
				<p className="text-sm text-text-secondary">
					{ANSWER_INPUT_MESSAGES.unsupportedType(question.questionType)}
				</p>
			);
	}
}
