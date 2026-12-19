import { useRef } from 'react';
import { UI_MESSAGES } from '@/shared/ui/ui-messages.const';
import { IconButton } from '@/shared/ui/icon-button';
import { AnswerOption } from '@/shared/ui/answer-option';
import { ArrowDown, ArrowUp } from '@/shared/icons';
import { Button } from '@/shared/ui/button';
import { Input } from '@/shared/ui/input';
import { Label } from '@/shared/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/shared/ui/select';
import { ANSWER_INPUT_MESSAGES } from '../configurations/messages.const';
import type { AnswerableQuestion, AnswerValue } from '../models/view/answer-input.model';
import { formatAnswerText, moveOrderingItem, pickChoice } from '../utils/answer-input.utility';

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
							<AnswerOption
								key={answer.id}
								text={formatAnswerText(question.questionType, answer.text)}
								selected={isSelected}
								multiple={question.questionType === 'MultipleChoice'}
								compact={liveTiles}
								disabled={disabled}
								onSelect={() => onChange(pickChoice(question.questionType, value, answer.id))}
							/>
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
						const usedElsewhere = new Set(
							Object.entries(matches)
								.filter(([rowId, text]) => Number(rowId) !== answer.id && Boolean(text))
								.map(([, text]) => text),
						);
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
											<SelectItem
												key={option}
												value={option}
												disabled={usedElsewhere.has(option)}
											>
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
			return (
				<OrderingInput
					question={question}
					value={value}
					onChange={onChange}
					disabled={disabled}
				/>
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

function OrderingInput({
	question,
	value,
	onChange,
	disabled,
}: Pick<AnswerInputViewProps, 'question' | 'value' | 'onChange' | 'disabled'>) {
	const listRef = useRef<HTMLOListElement>(null);
	const byId = new Map(question.answers.map((answer) => [answer.id, answer]));
	const isSet = value?.kind === 'ordering';
	const order = isSet ? value.answerIds : question.answers.map((answer) => answer.id);

	const move = (answerId: number, index: number, delta: -1 | 1) => {
		const nextIndex = index + delta;
		const nextOrder = moveOrderingItem(order, index, delta);
		onChange({ kind: 'ordering', answerIds: nextOrder });

		const hitStart = delta === -1 && nextIndex === 0;
		const hitEnd = delta === 1 && nextIndex === nextOrder.length - 1;
		if (hitStart || hitEnd) {
			const fallbackDir = hitStart ? 'down' : 'up';
			requestAnimationFrame(() => {
				const target = listRef.current?.querySelector<HTMLButtonElement>(
					`button[data-order-move="${answerId}-${fallbackDir}"]`,
				);
				target?.focus();
			});
		}
	};

	return (
		<div className="space-y-2.5">
			<ol ref={listRef} className="space-y-2">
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
								className="size-10"
								data-order-move={`${answerId}-up`}
								disabled={disabled || index === 0}
								disabledReason={disabled ? undefined : UI_MESSAGES.firstItem}
								label={ANSWER_INPUT_MESSAGES.moveUp(text)}
								onClick={() => move(answerId, index, -1)}
							>
								<ArrowUp className="h-4 w-4" aria-hidden="true" />
							</IconButton>
							<IconButton
								type="button"
								className="size-10"
								data-order-move={`${answerId}-down`}
								disabled={disabled || index === order.length - 1}
								disabledReason={disabled ? undefined : UI_MESSAGES.lastItem}
								label={ANSWER_INPUT_MESSAGES.moveDown(text)}
								onClick={() => move(answerId, index, 1)}
							>
								<ArrowDown className="h-4 w-4" aria-hidden="true" />
							</IconButton>
						</li>
					);
				})}
			</ol>
			{isSet ? (
				<p className="text-xs text-text-muted">{ANSWER_INPUT_MESSAGES.orderSaved}</p>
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
