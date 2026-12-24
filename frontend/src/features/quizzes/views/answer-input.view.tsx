import { localize } from '@/lib/language';
import { useRef, useState } from 'react';
import { cn } from '@/lib/cn';
import { UI_MESSAGES } from '@/shared/ui/ui-messages.const';
import { IconButton } from '@/shared/ui/icon-button';
import { AnswerOption } from '@/shared/ui/answer-option';
import { ArrowDown, ArrowUp, GripVertical, X } from '@/shared/icons';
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
	hideEmptyMatchClear?: boolean;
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
	hideEmptyMatchClear = false,
	onSubmit,
}: AnswerInputViewProps) {
	const typeLabel = ANSWER_INPUT_MESSAGES.questionTypeLabel[question.questionType];
	return (
		<div className="space-y-3">
			{typeLabel && (
				<p
					className={
						liveTiles
							? 'max-lg:sr-only text-xs font-medium text-text-muted'
							: 'text-xs font-medium text-text-muted'
					}
				>
					{typeLabel}
				</p>
			)}
			<AnswerInputBody
				liveTiles={liveTiles}
				hideEmptyMatchClear={hideEmptyMatchClear}
				question={question}
				value={value}
				onChange={onChange}
				disabled={disabled}
				onSubmit={onSubmit}
			/>
		</div>
	);
}

export function AnswerInputBody({
	question,
	value,
	onChange,
	disabled = false,
	liveTiles = false,
	hideEmptyMatchClear = false,
	onSubmit,
}: AnswerInputViewProps) {
	switch (question.questionType) {
		case 'SingleChoice':
		case 'TrueFalse':
		case 'MultipleChoice': {
			const selected = value?.kind === 'choice' ? value.answerIds : [];
			return (
				<div
					className={
						liveTiles
							? 'grid gap-2.5 sm:grid-cols-2 sm:max-lg:[&_button]:min-h-24'
							: 'space-y-2.5'
					}
				>
					{question.answers.map((answer, index) => {
						const isSelected = selected.includes(answer.id);
						return (
							<AnswerOption
								key={answer.id}
								text={formatAnswerText(question.questionType, answer.text)}
								selected={isSelected}
								multiple={question.questionType === 'MultipleChoice'}
								compact={liveTiles}
								letter={
									liveTiles && index < 26
										? String.fromCharCode(65 + index)
										: undefined
								}
								disabled={disabled}
								onSelect={() =>
									onChange(pickChoice(question.questionType, value, answer.id))
								}
							/>
						);
					})}
				</div>
			);
		}

		case 'FillInTheBlank': {
			const id = 'answer-text-' + question.id;
			if (question.codeInput)
				return (
					<label className="grid gap-2">
						{localize('Code (text comparison only)', 'Mã nguồn (chấm theo văn bản)')}
						<textarea
							className="min-h-32 rounded-lg border bg-surface-subtle/90 p-3 font-mono"
							spellCheck={false}
							autoCapitalize="off"
							autoComplete="off"
							disabled={disabled}
							value={value?.kind === 'text' ? value.text : ''}
							onChange={(event) =>
								onChange({ kind: 'text', text: event.target.value })
							}
						/>
					</label>
				);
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
								.filter(
									([rowId, text]) => Number(rowId) !== answer.id && Boolean(text),
								)
								.map(([, text]) => text),
						);
						return (
							<div
								key={answer.id}
								className={cn(
									'grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2 rounded-control border px-3 py-2 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto]',
									matches[answer.id]
										? 'border-brand bg-brand-subtle'
										: 'border-border-default bg-surface',
								)}
							>
								<Label
									htmlFor={id}
									className="col-span-full text-sm text-text-primary sm:col-span-1"
								>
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
								<div
									inert={hideEmptyMatchClear && !matches[answer.id]}
									aria-hidden={hideEmptyMatchClear && !matches[answer.id]}
									className={
										hideEmptyMatchClear && !matches[answer.id]
											? 'invisible'
											: undefined
									}
								>
									<IconButton
										label={ANSWER_INPUT_MESSAGES.clearMatch(answer.text)}
										disabled={disabled || !matches[answer.id]}
										onClick={() => {
											const next = { ...matches };
											delete next[answer.id];
											onChange({ kind: 'matching', matches: next });
											document.getElementById(id)?.focus();
										}}
									>
										<X aria-hidden="true" />
									</IconButton>
								</div>
							</div>
						);
					})}
				</div>
			);
		}

		case 'Ordering': {
			return (
				<OrderingInput
					key={question.id}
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
	const dragging = useRef<number | null>(null);
	const [dropIndex, setDropIndex] = useState<number | null>(null);
	function indexAt(y: number) {
		const rows = Array.from(listRef.current?.children ?? []);
		const index = rows.findIndex((row) => y < row.getBoundingClientRect().bottom);
		return index === -1 ? rows.length - 1 : index;
	}
	const byId = new Map(question.answers.map((answer) => [answer.id, answer]));
	const isSet = value?.kind === 'ordering';
	const order = isSet ? value.answerIds : question.answers.map((answer) => answer.id);

	const move = (answerId: number, index: number, delta: -1 | 1, fromHandle = false) => {
		const nextIndex = index + delta;
		const nextOrder = moveOrderingItem(order, index, delta);
		onChange({ kind: 'ordering', answerIds: nextOrder });

		const hitStart = delta === -1 && nextIndex === 0;
		const hitEnd = delta === 1 && nextIndex === nextOrder.length - 1;
		if (fromHandle || hitStart || hitEnd) {
			const fallbackDir = hitStart ? 'down' : 'up';
			requestAnimationFrame(() => {
				const target = listRef.current?.querySelector<HTMLButtonElement>(
					fromHandle
						? `button[data-order-handle="${answerId}"]`
						: `button[data-order-move="${answerId}-${fallbackDir}"]`,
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
							className={cn(
								'flex items-center gap-1 rounded-control border px-2 py-2 text-sm text-text-primary',
								dropIndex === index
									? 'border-brand bg-brand-subtle'
									: 'border-border-default bg-surface',
							)}
						>
							<button
								type="button"
								aria-label={ANSWER_INPUT_MESSAGES.reorder(text)}
								aria-keyshortcuts="ArrowUp ArrowDown"
								data-order-handle={answerId}
								disabled={disabled || order.length < 2}
								className="flex min-h-11 min-w-11 touch-none select-none items-center rounded-control text-text-secondary enabled:cursor-grab enabled:hover:bg-brand-subtle enabled:active:cursor-grabbing"
								onPointerDown={(event) => {
									if (
										!event.isPrimary ||
										event.button !== 0 ||
										dragging.current !== null
									)
										return;
									event.currentTarget.focus();
									dragging.current = event.pointerId;
									event.currentTarget.setPointerCapture(event.pointerId);
									setDropIndex(index);
								}}
								onPointerMove={(event) => {
									if (dragging.current === event.pointerId)
										setDropIndex(indexAt(event.clientY));
								}}
								onPointerUp={(event) => {
									if (disabled || dragging.current !== event.pointerId) return;
									dragging.current = null;
									setDropIndex(null);
									const target = indexAt(event.clientY);
									if (target === index || target < 0) return;
									const next = [...order];
									next.splice(index, 1);
									next.splice(target, 0, answerId);
									onChange({ kind: 'ordering', answerIds: next });
								}}
								onLostPointerCapture={() => {
									dragging.current = null;
									setDropIndex(null);
								}}
								onKeyDown={(event) => {
									if (dragging.current !== null) {
										if (event.key === 'Escape') {
											event.currentTarget.releasePointerCapture(
												dragging.current,
											);
											dragging.current = null;
											setDropIndex(null);
										}
										return;
									}
									if (event.key !== 'ArrowUp' && event.key !== 'ArrowDown')
										return;
									event.preventDefault();
									const delta = event.key === 'ArrowUp' ? -1 : 1;
									if (order[index + delta] !== undefined)
										move(answerId, index, delta, true);
								}}
							>
								<GripVertical aria-hidden="true" className="size-4" />
								{index + 1}
							</button>
							<span className="min-w-0 flex-1 wrap-anywhere">{text}</span>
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
