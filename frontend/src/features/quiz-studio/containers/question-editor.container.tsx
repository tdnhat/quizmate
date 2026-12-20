import { publishErrorLabel } from '../configurations/publish-error-label';
import type { answerFieldIssues } from '../utils/validate-for-publish.utility';
import { MatchingAnswersView } from '../views/matching-answers.view';
import { FillBlankAnswersView } from '../views/fill-blank-answers.view';
import { FillBlankPromptView } from '../views/fill-blank-prompt.view';
import { variantTarget, type BlankEdit } from '../utils/fill-blank.utility';
import { optionLetter } from '../utils/option-letter.utility';
import { ChoiceAnswersView } from '../views/choice-answers.view';
import { TrueFalseAnswersView } from '../views/true-false-answers.view';
import { QuestionTypePicker } from '../views/question-type-picker.view';
import { notify } from '@/shared/notify';
import { ConfirmDialog } from '@/shared/ui/confirm-dialog';
import { hasOrphanExplanation } from '../configurations/quiz-studio.schema';
import { convertedAnswers, planTypeChange } from '../utils/question-type-transition.utility';
import { OrderingAnswersView } from '../views/ordering-answers.view';
import { IconButton } from '@/shared/ui/icon-button';
import { memo, useEffect, useId, useRef, useState } from 'react';
import {
	Controller,
	type UseFormReturn,
	useFieldArray,
	useFormState,
	useWatch,
} from 'react-hook-form';
import type { TopicResponse } from '@/features/curriculum';
import { FormField } from '@/shared/forms/form-field';
import { ChevronDown, Plus, Trash2 } from '@/shared/icons';
import { Button } from '@/shared/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/shared/ui/card';
import { Checkbox } from '@/shared/ui/checkbox';
import { Input } from '@/shared/ui/input';
import { Label } from '@/shared/ui/label';
import { QUIZ_STUDIO_MESSAGES } from '../configurations/messages.const';
import type { QuizStudioFormValues, StudioQuestionValues } from '../configurations/quiz-studio.schema';
import {
	createEmptyAnswer,
	toGradingConfig,
	EXCLUSIVE_CORRECT_TYPES,
	PARTIAL_CREDIT_TYPES,
} from '../mappers/quiz-studio-form.mapper';
import { QuestionAdvancedOptionsContainer } from './question-advanced-options.container';

type StudioQuestionType = StudioQuestionValues['questionType'];

/** Fewest answer rows each type keeps; true/false is fixed at two. */
const MIN_ROWS: Record<StudioQuestionType, number> = {
	SingleChoice: 2,
	MultipleChoice: 2,
	TrueFalse: 2,
	FillInTheBlank: 1,
	Matching: 2,
	Ordering: 2,
};

export interface QuestionEditorContainerProps {
	questionIndex: number;
	answerErrors?: ReturnType<typeof answerFieldIssues>;
	choiceError?: string;
	invalidKey?: boolean;
	onChoiceChange?: () => void;
	initiallyExpanded?: boolean;
	advancedErrors?: Record<string, string>;
	form: UseFormReturn<QuizStudioFormValues>;
	topics: TopicResponse[];
	disabled: boolean;
	canRemove: boolean;
	onRemove: () => void;
}

/**
 * One question card: the shared fields, then the answer editor for its type. Memoized: a parent re-render
 * with the same props, such as the studio following a keystroke elsewhere, skips it.
 */
export const QuestionEditorContainer = memo(function QuestionEditorContainer({
	questionIndex,
	answerErrors = [],
	choiceError,
	invalidKey,
	onChoiceChange,
	initiallyExpanded = false,
	advancedErrors,
	form,
	topics,
	disabled,
	canRemove,
	onRemove,
}: QuestionEditorContainerProps) {
	const { control } = form;
	const base = `questions.${questionIndex}` as const;
	const answersArray = useFieldArray({ control, name: `${base}.answers` });
	const questionType = useWatch({ control, name: `${base}.questionType` });
	const contentFormat = useWatch({ control, name: `${base}.contentFormat` });
	const isFill = questionType === 'FillInTheBlank';
	const isMatching = questionType === 'Matching';
	const pairs = useWatch({ control, name: `${base}.answers`, disabled: !isMatching });
	const matching = QUIZ_STUDIO_MESSAGES.matching;
	const idPrefix = `studio-q${questionIndex}`;
	const { errors } = useFormState({ control, name: `${base}` });
	const questionErrors = errors.questions?.[questionIndex];
	const hasAdvancedError = Boolean(
		questionErrors?.points ||
			questionErrors?.explanation ||
			advancedErrors ||
			questionErrors?.topicId ||
			questionErrors?.cognitiveLevel ||
			questionErrors?.timeLimitSeconds ||
			questionErrors?.audioUrl,
	);
	const typePicker = useRef<HTMLDivElement>(null);
	const choiceGroup = useRef<HTMLFieldSetElement>(null);
	const choiceErrorId = `${idPrefix}-choice-error`;
	const { submitCount } = useFormState({ control });
	useEffect(() => {
		if (!choiceError) return;
		const first = choiceGroup.current?.querySelector<HTMLElement>('[data-answer-key], [data-replace-pair]');
		first?.focus({ preventScroll: true });
		first?.scrollIntoView?.({ block: 'center' });
	}, [choiceError, submitCount]);

	// Field errors always reveal hidden settings.
	const [isAdvancedOpen, setIsAdvancedOpen] = useState(initiallyExpanded);
	const showAdvanced = isAdvancedOpen || hasAdvancedError;
	const advancedRegionId = `${idPrefix}-more-options`;

	const isExclusive = EXCLUSIVE_CORRECT_TYPES.includes(questionType);
	const isOrdering = questionType === 'Ordering';
	const choiceName = `choice-${useId()}`;
	const [moveNotice, setMoveNotice] = useState('');
	const isChoice = questionType === 'SingleChoice' || questionType === 'MultipleChoice';
	const canAddRows = questionType !== 'TrueFalse';
	const canRemoveRow = canAddRows && answersArray.fields.length > MIN_ROWS[questionType];
	const [removingKey, setRemovingKey] = useState<number>();
	const removalIndex = answersArray.fields.findIndex((row) => row.clientKey === removingKey);

	const [pending, setPending] = useState<{
		plan: ReturnType<typeof planTypeChange>;
		snapshot: string;
	}>();
	const changeMessages = QUIZ_STUDIO_MESSAGES.typeChange;
	const applyType = (next: StudioQuestionType, keep?: number) => {
		const current = form.getValues(base);
		const rows = convertedAnswers(current, next, keep);
		// Keep edits to settings that will become hidden after switching type.
		form.setValue(`${base}.gradingConfig`, toGradingConfig(current));
		form.setValue(`${base}.questionType`, next, { shouldDirty: true });
		answersArray.replace(rows);
		setMoveNotice('');
		onChoiceChange?.();
	};
	const changeType = (next: StudioQuestionType) => {
		const current = form.getValues(base);
		if (disabled || current.questionType === next) return;
		const plan = planTypeChange(current, next);
		if (plan.losses.length) {
			setPending({ plan, snapshot: JSON.stringify(current) });
			return;
		}
		applyType(next);
	};

	const markCorrect = (answerIndex: number, checked: boolean) => {
		if (disabled) return;
		if (checked) onChoiceChange?.();
		if (!isExclusive) {
			form.setValue(`${base}.answers.${answerIndex}.isCorrect`, checked, {
				shouldDirty: true,
			});
			return;
		}
		answersArray.fields.forEach((_, index) => {
			form.setValue(`${base}.answers.${index}.isCorrect`, index === answerIndex, {
				shouldDirty: true,
			});
		});
	};

	const answerPlaceholder =
		questionType === 'FillInTheBlank'
			? QUIZ_STUDIO_MESSAGES.fields.acceptedAnswerPlaceholder
			: questionType === 'Matching'
				? QUIZ_STUDIO_MESSAGES.fields.matchLeftPlaceholder
				: questionType === 'Ordering'
					? QUIZ_STUDIO_MESSAGES.fields.orderItemPlaceholder
					: QUIZ_STUDIO_MESSAGES.fields.answerTextPlaceholder;

	const answerLabel = (answerIndex: number) =>
		questionType === 'FillInTheBlank'
			? QUIZ_STUDIO_MESSAGES.blank.variant(answerIndex + 1)
			: questionType === 'Matching'
				? matching.left(answerIndex + 1)
				: questionType === 'Ordering'
					? QUIZ_STUDIO_MESSAGES.fields.orderItem(answerIndex + 1)
					: QUIZ_STUDIO_MESSAGES.fields.answerText;

	const groupDescription = choiceError ? choiceErrorId : answerErrors.length ? `${idPrefix}-errors` : undefined;
	const issueId = (index: number) => `${idPrefix}-answer-error-${index}`;
	const answerDescription = (index: number, field: 'text' | 'matchText') =>
		answerErrors.flatMap(({ targets }, i) =>
			targets.includes(`answers.${index}.${field}`) ? [issueId(i)] : [],
		).join(' ') || undefined;

	// Each field needs its own focus ref, while native radios share a name for arrow-key navigation.
	const renderKey = (index: number, label: string) => (
		<Controller
			control={control}
			name={`${base}.answers.${index}.isCorrect`}
			render={({ field }) => (
				<input
					ref={field.ref}
					data-answer-key=""
					type={isExclusive ? 'radio' : 'checkbox'}
					name={isExclusive ? choiceName : field.name}
					value={answersArray.fields[index].id}
					checked={field.value}
					onChange={(event) => markCorrect(index, event.currentTarget.checked)}
					onBlur={field.onBlur}
					disabled={disabled}
					aria-label={label}
					aria-describedby={groupDescription}
					aria-invalid={choiceError || invalidKey ? true : undefined}
					className="size-5 shrink-0 cursor-pointer accent-brand-default disabled:cursor-default"
				/>
			)}
		/>
	);

	const renderAnswerText = (answerIndex: number, explanation: string) => (
		<Controller
			control={control}
			name={`${base}.answers.${answerIndex}.text`}
			render={({ field }) => {
				const orphan = hasOrphanExplanation(questionType, field.value, explanation);
				const description = answerDescription(answerIndex, 'text');
				return (
					<>
						<Input
							{...field}
							className="min-h-11 min-w-0 px-2"
							aria-invalid={orphan || !!description || undefined}
							aria-describedby={orphan ? `${idPrefix}-explanation-${answerIndex}` : description}
							id={`${idPrefix}-a${answerIndex}`}
							aria-label={isChoice
								? QUIZ_STUDIO_MESSAGES.choice.text(optionLetter(answerIndex))
								: answerLabel(answerIndex)}
							placeholder={answerPlaceholder}
							onKeyDown={(event) => {
								if (event.key !== 'Enter' || event.nativeEvent.isComposing) return;
								event.preventDefault();
								if (isMatching) {
									form.setFocus(`${base}.answers.${answerIndex}.matchText`);
									return;
								}
								if (!canAddRows) return;
								answersArray.insert(
									answerIndex + 1,
									createEmptyAnswer({ isCorrect: questionType === 'FillInTheBlank' }),
									{ focusName: `${base}.answers.${answerIndex + 1}.text` },
								);
							}}
							disabled={disabled}
						/>
						{orphan && (
							<span id={`${idPrefix}-explanation-${answerIndex}`} role="alert" className="text-sm text-danger">
								{QUIZ_STUDIO_MESSAGES.blankExplanation}
							</span>
						)}
					</>
				);
			}}
		/>
	);

	const focusAnswer = (index: number) => {
		const group = choiceGroup.current;
		window.requestAnimationFrame(() => {
			if (!group?.isConnected) return;
			form.setFocus(`${base}.answers.${index}.text`);
			if (group.contains(document.activeElement)) document.activeElement?.scrollIntoView?.({ block: 'nearest' });
		});
	};
	const moveAnswer = (from: number, to: number) => {
		if (disabled || from === to || !answersArray.fields[from] || !answersArray.fields[to]) return;
		const handle = isOrdering && document.activeElement instanceof HTMLButtonElement &&
			document.activeElement.hasAttribute('data-order-handle') && choiceGroup.current?.contains(document.activeElement)
			? document.activeElement : null;
		answersArray.move(from, to);
		if (isOrdering) setMoveNotice(QUIZ_STUDIO_MESSAGES.ordering.moved(from + 1, to + 1));
		else if (isMatching) setMoveNotice(matching.moved(to + 1));
		else if (isFill) setMoveNotice(QUIZ_STUDIO_MESSAGES.blank.moved(to + 1));
		else setMoveNotice(QUIZ_STUDIO_MESSAGES.choice.moved(optionLetter(from), optionLetter(to)));
		if (handle) {
			window.requestAnimationFrame(() => {
				if (!handle.isConnected) return;
				handle.focus({ preventScroll: true });
				handle.scrollIntoView?.({ block: 'nearest' });
			});
		} else focusAnswer(to);
	};
	const removeAnswer = (index: number) => {
		if (disabled || !canRemoveRow) return;
		answersArray.remove(index);
		setMoveNotice('');
		focusAnswer(Math.min(index, answersArray.fields.length - 2));
	};

	const requestChoiceRemoval = (index: number) => {
		const row = form.getValues(`${base}.answers.${index}`);
		if (!row || disabled || !canRemoveRow) return;
		if (row.id != null || row.text.trim() || row.explanation.trim() || row.isCorrect || row.matchText.trim()) {
			setRemovingKey(row.clientKey);
		} else removeAnswer(index);
	};

	const applyBlank = (edit: BlankEdit, original: string) => {
		const current = form.getValues(base);
		if (disabled || current.questionType !== 'FillInTheBlank' || current.text !== original) {
			return changeMessages.changed;
		}
		const target = variantTarget(current, edit.variant);
		if (target.kind === 'conflict') return QUIZ_STUDIO_MESSAGES.blank.conflict;

		form.setValue(`${base}.text`, edit.text, { shouldDirty: true, shouldValidate: true });
		if (edit.moving) return;
		if (target.kind === 'append' && edit.variant) {
			answersArray.append(createEmptyAnswer({ text: edit.variant, isCorrect: true }), { shouldFocus: false });
		} else if (target.kind === 'fill' && edit.variant) {
			form.setValue(`${base}.answers.${target.index}.text`, edit.variant, { shouldDirty: true });
		}
		focusAnswer(!edit.variant && target.kind === 'append' ? 0 : target.index);
	};

	return (
		<div
			id={`studio-question-${questionIndex}`}
			className="min-w-0"
		>
			{isChoice && removalIndex >= 0 && (
				<ConfirmDialog open tone="danger"
					title={QUIZ_STUDIO_MESSAGES.choice.remove(optionLetter(removalIndex))}
					message={QUIZ_STUDIO_MESSAGES.choice.removeNote}
					confirmText={QUIZ_STUDIO_MESSAGES.choice.remove(optionLetter(removalIndex))}
					onOpenChange={(open) => { if (!open) setRemovingKey(undefined); }}
					onConfirm={() => {
						const index = form.getValues(`${base}.answers`).findIndex((row) => row.clientKey === removingKey);
						if (index >= 0) removeAnswer(index);
						setRemovingKey(undefined);
					}}
				/>
			)}
			{pending && (
				<ConfirmDialog
					open
					tone="danger"
					title={pending.plan.next === questionType
						? QUIZ_STUDIO_MESSAGES.choice.resetTitle
						: changeMessages.title(QUIZ_STUDIO_MESSAGES.questionTypeLabels[pending.plan.next])}
					message={pending.plan.losses.map((key) => changeMessages.losses[key]).join(' ')}
					confirmText={pending.plan.next === questionType ? QUIZ_STUDIO_MESSAGES.choice.reset : changeMessages.confirm}
					replacement={pending.plan.choices.length ? {
						label: changeMessages.keep,
						options: pending.plan.choices,
						required: true,
					} : undefined}
					onConfirm={({ replacementId }) => {
						if (disabled || JSON.stringify(form.getValues(base)) !== pending.snapshot) {
							notify.info(changeMessages.changed);
							return;
						}
						applyType(pending.plan.next, replacementId);
					}}
					onOpenChange={(open) => {
						if (open) return;
						setPending(undefined);
						window.requestAnimationFrame(() => {
							typePicker.current
								?.querySelector<HTMLElement>('[role="combobox"],select')?.focus();
						});
					}}
				/>
			)}
			<Card className="min-w-0 border-border-default bg-surface">
				<CardHeader className="flex flex-row flex-wrap items-center justify-between gap-1 space-y-0 px-3 pb-3 @sm:px-6">
					<CardTitle className="text-base text-text-primary">
						{QUIZ_STUDIO_MESSAGES.fields.questionText} {questionIndex + 1}
					</CardTitle>
					{canRemove && (
						<IconButton
							type="button"
							disabled={disabled}
							label={QUIZ_STUDIO_MESSAGES.removeQuestionButton}
							onClick={onRemove}
							className="size-11 text-danger hover:text-danger-hover md:size-11"
						>
							<Trash2 className="h-4 w-4" aria-hidden="true" />
						</IconButton>
					)}
				</CardHeader>

				<CardContent className="@container min-w-0 space-y-4 px-3 @sm:px-6">
					<div ref={typePicker} data-question-type="" className="min-w-0 @lg:max-w-xs">
						<FormField control={control} name={`${base}.questionType`}
							label={QUIZ_STUDIO_MESSAGES.fields.questionType}>
							{(field, fieldProps) => (
								<QuestionTypePicker {...fieldProps} value={field.value}
									onChange={changeType} disabled={disabled} />
							)}
						</FormField>
					</div>
					<div className="min-w-0">
						<FormField
							control={control}
							name={`${base}.text`}
							label={QUIZ_STUDIO_MESSAGES.fields.questionText}
						>
							{(field, fieldProps) => isFill ? (
								<FillBlankPromptView
									{...fieldProps}
									inputRef={field.ref}
									value={field.value}
									format={contentFormat}
									onChange={field.onChange}
									onBlur={field.onBlur}
									onApply={applyBlank}
									disabled={disabled}
								/>
							) : (
								<Input
									{...field}
									{...fieldProps}
									placeholder={QUIZ_STUDIO_MESSAGES.fields.questionTextPlaceholder}
									disabled={disabled}
								/>
							)}
						</FormField>

					</div>

					<fieldset
						ref={choiceGroup}
						aria-describedby={groupDescription}
						className="min-w-0 space-y-2"
					>
						<legend className="text-sm text-text-secondary">
							{QUIZ_STUDIO_MESSAGES.answerHints[questionType]}
						</legend>

						{choiceError && (
							<p id={choiceErrorId} role="alert" className="text-sm font-semibold text-danger">
								{choiceError}
							</p>
						)}
						{isChoice ? (
							<>
								<ChoiceAnswersView
									rows={answersArray.fields.map((row, index) => ({
										id: row.id,
										text: renderAnswerText(index, row.explanation),
										control: renderKey(index, QUIZ_STUDIO_MESSAGES.choice.correct(optionLetter(index))),
									}))}
									disabled={disabled}
									onMove={moveAnswer}
									onRemove={canRemoveRow ? requestChoiceRemoval : undefined}
								/>
								<span className="sr-only" role="status">{moveNotice}</span>
							</>
						) : questionType === 'TrueFalse' ? (
							<TrueFalseAnswersView
								rows={answersArray.fields}
								disabled={disabled}
								renderRadio={renderKey}
								onReplace={() => setPending({
									plan: { next: 'TrueFalse', losses: ['replace'], choices: [] },
									snapshot: JSON.stringify(form.getValues(base)),
								})}
							/>
						) : isFill ? (
							<>
								<FillBlankAnswersView
									disabled={disabled}
									onMove={moveAnswer}
									onRemove={removeAnswer}
									rows={answersArray.fields.map((row, index) => ({
										id: row.id,
										input: renderAnswerText(index, row.explanation),
										hasExplanation: !!row.explanation.trim(),
										acceptance: (
											<Controller
												control={control}
												name={`${base}.answers.${index}.isCorrect`}
												render={({ field }) => field.value ? <></> : (
													<div className="text-sm text-text-secondary">
														<p>{QUIZ_STUDIO_MESSAGES.blank.inactive}</p>
														<Button type="button" variant="outline" disabled={disabled}
															className="min-h-11" onClick={() => field.onChange(true)}>
															{QUIZ_STUDIO_MESSAGES.blank.accept}
														</Button>
													</div>
												)}
											/>
										),
									}))}
								/>
								<span className="sr-only" role="status">{moveNotice}</span>
							</>
						) : isMatching ? (
							<>
								<MatchingAnswersView
									disabled={disabled}
									onMove={moveAnswer}
									onRemove={canRemoveRow ? removeAnswer : undefined}
									onDisconnect={(index) => {
										const path = `${base}.answers.${index}.matchText` as const;
										form.setValue(path, '', { shouldDirty: true });
										window.requestAnimationFrame(() => form.setFocus(path));
									}}
									onConnect={(from, to) => {
										// RHF keys identify rows even before autosave assigns database IDs.
										const a = answersArray.fields.findIndex((row) => row.id === from);
										const b = answersArray.fields.findIndex((row) => row.id === to);
										if (disabled || a < 0 || b < 0 || a === b) return;
										const first = `${base}.answers.${a}.matchText` as const;
										const second = `${base}.answers.${b}.matchText` as const;
										const previous = form.getValues(first);
										form.setValue(first, form.getValues(second), { shouldDirty: true });
										form.setValue(second, previous, { shouldDirty: true });
										form.setFocus(first);
									}}
									rows={answersArray.fields.map((row, index) => ({
										id: row.id,
										linked: !!pairs?.[index]?.matchText?.trim(),
										left: renderAnswerText(index, row.explanation),
										right: (
											<Controller
												control={control}
												name={`${base}.answers.${index}.matchText`}
												render={({ field }) => (
													<Input {...field} disabled={disabled} maxLength={500}
														className="min-h-11 min-w-0 px-2"
														aria-label={matching.right(index + 1)}
														aria-invalid={!!answerDescription(index, 'matchText') || undefined}
														aria-describedby={answerDescription(index, 'matchText')}
														placeholder={QUIZ_STUDIO_MESSAGES.fields.matchRightPlaceholder}
														onKeyDown={(event) => {
															if (event.key !== 'Enter' || event.nativeEvent.isComposing) return;
															event.preventDefault();
															if (index + 1 === answersArray.fields.length) {
																answersArray.append(createEmptyAnswer(), { shouldFocus: false });
															}
															focusAnswer(index + 1);
														}}
													/>
												)}
											/>
										),
									}))}
								/>
								<span className="sr-only" role="status">{moveNotice}</span>
							</>
						) : isOrdering ? (
							<>
								<OrderingAnswersView
									rows={answersArray.fields.map((row, index) => ({
										id: row.id,
										input: renderAnswerText(index, row.explanation),
									}))}
									disabled={disabled}
									onMove={moveAnswer}
									onRemove={canRemoveRow ? removeAnswer : undefined}
								/>
								<span role="status" className="sr-only">{moveNotice}</span>
							</>
						) : null}
						{answerErrors.length > 0 && (
							<div id={`${idPrefix}-errors`} aria-live="polite">
								{answerErrors.map(({ message }, index) => message !== QUIZ_STUDIO_MESSAGES.blankExplanation && (
									<p key={issueId(index)} id={issueId(index)} className="wrap-anywhere text-sm text-danger">
										{publishErrorLabel(message)}
									</p>
								))}
							</div>
						)}
						<div className="flex flex-wrap items-center gap-4 pt-1">
							{canAddRows && (
								<Button
									type="button"
									variant="outline"
									size="sm"
									className="min-h-11"
									aria-label={isChoice ? QUIZ_STUDIO_MESSAGES.choice.add : undefined}
									disabled={disabled}
									onClick={() =>
										answersArray.append(
											createEmptyAnswer({
												isCorrect: questionType === 'FillInTheBlank',
											}),
											{ focusName: `${base}.answers.${answersArray.fields.length}.text` },
										)
									}
								>
									<Plus className="mr-1.5 h-3.5 w-3.5" aria-hidden="true" />
									{QUIZ_STUDIO_MESSAGES.addAnswerByType[questionType]}
								</Button>
							)}
							{questionType === 'FillInTheBlank' && (
								<Controller
									control={control}
									name={`${base}.caseSensitive`}
									render={({ field }) => (
										<div className="flex min-h-11 items-center gap-2">
											<Checkbox
												className="relative after:absolute after:-inset-3 after:content-['']"
												id={`${idPrefix}-case-sensitive`}
												checked={field.value}
												onCheckedChange={(checked) =>
													field.onChange(Boolean(checked))
												}
												disabled={disabled}
											/>
											<Label className="min-h-11 cursor-pointer" htmlFor={`${idPrefix}-case-sensitive`}>
												{QUIZ_STUDIO_MESSAGES.fields.caseSensitive}
											</Label>
										</div>
									)}
								/>
							)}
							{PARTIAL_CREDIT_TYPES.includes(questionType) && (
								<Controller
									control={control}
									name={`${base}.allowPartialCredit`}
									render={({ field }) => (
										<div className="flex min-h-11 flex-wrap items-center gap-2">
											<Checkbox
												className="relative after:absolute after:-inset-3 after:content-['']"
												id={`${idPrefix}-partial-credit`}
												aria-describedby={questionType === 'MultipleChoice' && field.value
													? `${idPrefix}-partial-hint` : undefined}
												checked={field.value}
												onCheckedChange={(checked) =>
													field.onChange(Boolean(checked))
												}
												disabled={disabled}
											/>
											<Label className="min-h-11 cursor-pointer" htmlFor={`${idPrefix}-partial-credit`}>
												{QUIZ_STUDIO_MESSAGES.fields.allowPartialCredit}
											</Label>
											{questionType === 'MultipleChoice' && field.value && (
												<p id={`${idPrefix}-partial-hint`} className="basis-full text-sm text-text-secondary">
													{QUIZ_STUDIO_MESSAGES.choice.partialHint}
												</p>
											)}
										</div>
									)}
								/>
							)}
						</div>
					</fieldset>
					<div className="border-t border-border-default pt-2">
						<Button type="button" variant="ghost" size="sm" className="min-h-11"
							aria-expanded={showAdvanced}
							aria-controls={advancedRegionId}
							aria-disabled={hasAdvancedError}
							onClick={() => {
								if (!hasAdvancedError) setIsAdvancedOpen((open) => !open);
							}}
						>
							<ChevronDown aria-hidden="true" className={showAdvanced ? '' : '-rotate-90'} />
							{QUIZ_STUDIO_MESSAGES.questionSettings}
						</Button>
						<div id={advancedRegionId} hidden={!showAdvanced} onFocusCapture={() => setIsAdvancedOpen(true)} className="pt-2">
							<QuestionAdvancedOptionsContainer
								issues={advancedErrors}
								id={`${advancedRegionId}-fields`}
								form={form}
								questionIndex={questionIndex}
								topics={topics}
								disabled={disabled}
							/>
						</div>
					</div>
				</CardContent>
			</Card>
		</div>
	);
});
