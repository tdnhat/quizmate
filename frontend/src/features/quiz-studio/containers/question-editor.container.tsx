import { useMediaQuery } from '@/shared/hooks/use-media-query';
import { StudioSelect } from '../views/studio-select.view';
import { COGNITIVE_LEVEL_VALUES } from '../configurations/quiz-studio.schema';
import '../styles/studio-theme.css';
import { StudioFormatBar } from '../views/studio-format-bar.view';
import { StudioContent } from '../views/studio-content.view';
import { studioFieldStyles } from '../configurations/studio-field-styles';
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
import { memo, useEffect, useId, useRef, useState } from 'react';
import { localize } from '@/lib/language';
import {
	Controller,
	type UseFormReturn,
	useFieldArray,
	useFormState,
	useWatch,
} from 'react-hook-form';
import type { TopicResponse } from '@/features/curriculum';
import { FormField } from '@/shared/forms/form-field';
import { RowActions } from '@/shared/ui/row-actions';
import { ArrowDown, ArrowUp, Copy, ChevronDown, Plus, Trash2 } from '@/shared/icons';
import { QUIZ_STUDIO_MESSAGES } from '../configurations/messages.const';
import type {
	QuizStudioFormValues,
	StudioQuestionValues,
} from '../configurations/quiz-studio.schema';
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
	promptError?: string;
	choiceError?: string;
	invalidKey?: boolean;
	onChoiceChange?: () => void;
	onValidateKey?: () => void;
	initiallyExpanded?: boolean;
	copilotOpen?: boolean;
	advancedErrors?: Record<string, string>;
	form: UseFormReturn<QuizStudioFormValues>;
	topics: TopicResponse[];
	disabled: boolean;
	subjectName?: string | null;
	difficultyLabel?: string;
	studioActions?: {
		count: number;
		move: (from: number, to: number) => void;
		duplicate: () => void;
	};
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
	promptError,
	choiceError,
	invalidKey,
	onChoiceChange,
	onValidateKey,
	initiallyExpanded = false,
	advancedErrors,
	form,
	topics,
	disabled,
	subjectName,
	difficultyLabel,
	copilotOpen,
	studioActions,
	canRemove,
	onRemove,
}: QuestionEditorContainerProps) {
	const { control } = form;
	const base = `questions.${questionIndex}` as const;
	const answersArray = useFieldArray({ control, name: `${base}.answers` });
	const questionType = useWatch({ control, name: `${base}.questionType` });
	const cognitiveLevel = useWatch({ control, name: `${base}.cognitiveLevel` });
	const contentFormat = useWatch({ control, name: `${base}.contentFormat` });
	const points = useWatch({ control, name: `${base}.points` });
	const isFill = questionType === 'FillInTheBlank';
	const codeInput = useWatch({ control, name: `${base}.codeInput` });
	const AnswerField = isFill && codeInput ? 'textarea' : 'input';
	const isMatching = questionType === 'Matching';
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
		const first = choiceGroup.current?.querySelector<HTMLElement>(
			'[data-answer-key], [data-replace-pair]',
		);
		first?.focus({ preventScroll: true });
		first?.scrollIntoView?.({ block: 'center' });
	}, [choiceError, submitCount]);

	// Field errors always reveal hidden settings.
	const [isAdvancedOpen, setIsAdvancedOpen] = useState(initiallyExpanded);
	const showAdvanced = isAdvancedOpen || hasAdvancedError;
	const advancedRegionId = `${idPrefix}-more-options`;
	const desktop = useMediaQuery('(min-width: 64rem)');
	const phone = useMediaQuery('(max-width: 39.999rem)');
	const copilotDesktop = desktop && !!copilotOpen;
	const desktopBank = !studioActions && desktop;

	const settingsProps = {
		levelInHeader: copilotDesktop || (!studioActions && !phone),
		desktopBank,
		inlineExplanation: desktopBank || (!studioActions && phone),
		issues: advancedErrors,
		id: `${advancedRegionId}-fields`,
		form,
		questionIndex,
		topics,
		disabled,
	};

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
		else onValidateKey?.();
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
			? codeInput
				? localize('Enter code answer snippet...', 'Nhập đoạn mã đáp án...')
				: QUIZ_STUDIO_MESSAGES.fields.acceptedAnswerPlaceholder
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

	const groupDescription = choiceError
		? choiceErrorId
		: answerErrors.some(({ targets }) => !(isMatching || isChoice) || !targets.length)
			? `${idPrefix}-errors`
			: undefined;
	const perRow = isChoice || isMatching;
	const issueId = (index: number, row?: number) =>
		`${idPrefix}-answer-error-${index}${perRow && row !== undefined ? '-' + row : ''}`;
	const rowError = (row: number) =>
		answerErrors.map(
			({ targets, message }, index) =>
				targets.some((path) => path.startsWith(`answers.${row}.`)) && (
					<p
						data-field-error=""
						key={issueId(index, row)}
						id={issueId(index, row)}
						className={
							isChoice
								? 'col-start-3 -col-end-1 px-2 pb-2 text-sm text-danger wrap-anywhere'
								: 'col-span-full text-sm text-danger wrap-anywhere'
						}
					>
						{publishErrorLabel(message)}
					</p>
				),
		);
	const answerDescription = (index: number, field: 'text' | 'matchText') =>
		answerErrors
			.flatMap(({ targets }, i) =>
				targets.includes(`answers.${index}.${field}`) ? [issueId(i, index)] : [],
			)
			.join(' ') || undefined;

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
					className={
						isChoice
							? 'studio-option-key shrink-0'
							: 'size-5 shrink-0 cursor-pointer accent-[var(--studio-accent)] disabled:cursor-default'
					}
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
						<AnswerField
							type={isFill && codeInput ? undefined : 'text'}
							{...field}
							rows={isFill && codeInput ? 5 : undefined}
							style={isFill && codeInput ? { fontFamily: 'monospace' } : undefined}
							autoComplete="off"
							className={
								isChoice
									? 'w-full min-h-9 min-w-0 border-0 bg-transparent px-1 text-[13px] text-inherit shadow-none focus-visible:-outline-offset-2 group-has-checked/option:placeholder:text-[var(--studio-accent-bright)]'
									: isFill && codeInput
										? 'w-full min-h-11 min-w-0 rounded-[var(--studio-radius-sm)] border border-[var(--studio-border-strong)] bg-surface-subtle px-2.5 py-2 font-mono text-sm shadow-none'
										: 'w-full min-h-11 min-w-0 rounded-[var(--studio-radius-sm)] border border-[var(--studio-border-strong)] bg-[var(--studio-surface)] px-2.5 text-sm shadow-none'
							}
							aria-invalid={orphan || !!description || undefined}
							aria-describedby={
								orphan ? `${idPrefix}-explanation-${answerIndex}` : description
							}
							id={`${idPrefix}-a${answerIndex}`}
							aria-label={
								isChoice
									? QUIZ_STUDIO_MESSAGES.choice.text(optionLetter(answerIndex))
									: answerLabel(answerIndex)
							}
							placeholder={answerPlaceholder}
							onKeyDown={(event) => {
								if (
									(isFill && codeInput) ||
									event.key !== 'Enter' ||
									event.nativeEvent.isComposing
								)
									return;
								event.preventDefault();
								if (isMatching) {
									form.setFocus(`${base}.answers.${answerIndex}.matchText`);
									return;
								}
								if (!canAddRows) return;
								answersArray.insert(
									answerIndex + 1,
									createEmptyAnswer({
										isCorrect: questionType === 'FillInTheBlank',
									}),
									{ focusName: `${base}.answers.${answerIndex + 1}.text` },
								);
							}}
							disabled={disabled}
						/>
						{orphan && (
							<span
								data-field-error=""
								id={`${idPrefix}-explanation-${answerIndex}`}
								role="alert"
								className="text-sm text-danger"
							>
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
			if (group.contains(document.activeElement))
				document.activeElement?.scrollIntoView?.({ block: 'nearest' });
		});
	};
	const moveAnswer = (from: number, to: number) => {
		if (disabled || from === to || !answersArray.fields[from] || !answersArray.fields[to])
			return;
		const handle =
			isOrdering &&
			document.activeElement instanceof HTMLButtonElement &&
			document.activeElement.hasAttribute('data-order-handle') &&
			choiceGroup.current?.contains(document.activeElement)
				? document.activeElement
				: null;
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
		const removedKey = isChoice && form.getValues(`${base}.answers.${index}.isCorrect`);
		answersArray.remove(index);
		if (removedKey) onValidateKey?.();
		setMoveNotice('');
		focusAnswer(Math.min(index, answersArray.fields.length - 2));
	};

	const requestChoiceRemoval = (index: number) => {
		const row = form.getValues(`${base}.answers.${index}`);
		if (!row || disabled || !canRemoveRow) return;
		if (
			row.id != null ||
			row.text.trim() ||
			row.explanation.trim() ||
			row.isCorrect ||
			row.matchText.trim()
		) {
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
			answersArray.append(createEmptyAnswer({ text: edit.variant, isCorrect: true }), {
				shouldFocus: false,
			});
		} else if (target.kind === 'fill' && edit.variant) {
			form.setValue(`${base}.answers.${target.index}.text`, edit.variant, {
				shouldDirty: true,
			});
		}
		focusAnswer(!edit.variant && target.kind === 'append' ? 0 : target.index);
	};

	const [mediaField, setMediaField] = useState<'imageUrl' | 'audioUrl'>();
	const promptRef = useRef<HTMLTextAreaElement | null>(null);
	const insertFormat = (prefix: string, suffix: string, sample: string) => {
		const input = promptRef.current;
		if (disabled || !input) return;
		const { selectionStart: start, selectionEnd: end, value } = input;
		const content = value.slice(start, end) || sample;
		form.setValue(
			`${base}.text`,
			value.slice(0, start) + prefix + content + suffix + value.slice(end),
			{ shouldDirty: true },
		);
		input.focus();
		requestAnimationFrame(() =>
			input.setSelectionRange(start + prefix.length, start + prefix.length + content.length),
		);
	};

	return (
		<div
			id={`studio-question-${questionIndex}`}
			className={
				studioActions
					? 'flex min-h-0 min-w-0 flex-1 flex-col lg:h-full ' + studioFieldStyles
					: 'studio-workbench-overlay min-w-0'
			}
		>
			{isChoice && removalIndex >= 0 && (
				<ConfirmDialog
					open
					tone="danger"
					title={QUIZ_STUDIO_MESSAGES.choice.remove(optionLetter(removalIndex))}
					message={QUIZ_STUDIO_MESSAGES.choice.removeNote}
					confirmText={QUIZ_STUDIO_MESSAGES.choice.remove(optionLetter(removalIndex))}
					onOpenChange={(open) => {
						if (!open) setRemovingKey(undefined);
					}}
					onConfirm={() => {
						const index = form
							.getValues(`${base}.answers`)
							.findIndex((row) => row.clientKey === removingKey);
						if (index >= 0) removeAnswer(index);
						setRemovingKey(undefined);
					}}
				/>
			)}
			{pending && (
				<ConfirmDialog
					open
					tone="danger"
					title={
						pending.plan.next === questionType
							? QUIZ_STUDIO_MESSAGES.choice.resetTitle
							: changeMessages.title(
									QUIZ_STUDIO_MESSAGES.questionTypeLabels[pending.plan.next],
								)
					}
					message={pending.plan.losses.map((key) => changeMessages.losses[key]).join(' ')}
					confirmText={
						pending.plan.next === questionType
							? QUIZ_STUDIO_MESSAGES.choice.reset
							: changeMessages.confirm
					}
					replacement={
						pending.plan.choices.length
							? {
									label: changeMessages.keep,
									options: pending.plan.choices,
									required: true,
								}
							: undefined
					}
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
								?.querySelector<HTMLElement>(
									'[role="combobox"],select,button[aria-pressed="true"]',
								)
								?.focus();
						});
					}}
				/>
			)}
			<div className="flex min-h-0 min-w-0 flex-1 flex-col">
				<div
					className={
						studioActions
							? 'studio-question-scroll min-h-0 flex-1 px-3 py-4 md:px-5 lg:overflow-y-auto scroll-py-6'
							: 'min-w-0'
					}
				>
					<div className="mx-auto w-full max-w-[960px] space-y-5 rounded-container bg-surface p-4 sm:p-6">
						<header
							className={
								studioActions
									? 'studio-question-head space-y-3'
									: 'studio-question-head bank-editor-head'
							}
						>
							<p className="studio-copilot-question hidden text-xs font-semibold text-brand-strong">
								<span className="max-sm:hidden">
									{localize('Question', 'Câu')}{' '}
									{String(questionIndex + 1).padStart(2, '0')} ·{' '}
								</span>
								{questionType}
								{cognitiveLevel && ' · ' + cognitiveLevel}
							</p>
							{copilotDesktop ? (
								<div className="flex flex-wrap items-center gap-2">
									<span className="inline-flex shrink-0 items-center rounded-full bg-brand-subtle px-2.5 py-0.5 font-mono text-[11px] font-semibold text-brand-strong">
										{localize(
											`Question ${String(questionIndex + 1).padStart(2, '0')}`,
											`Câu ${String(questionIndex + 1).padStart(2, '0')}`,
										)}
									</span>
									<div ref={typePicker} data-question-type="">
										<FormField
											control={control}
											name={`${base}.questionType`}
											className="space-y-0 [&>label]:sr-only"
											label={QUIZ_STUDIO_MESSAGES.fields.questionType}
										>
											{(field, fieldProps) => (
												<QuestionTypePicker
													copilot={copilotDesktop}
													bank={!studioActions}
													{...fieldProps}
													value={field.value}
													onChange={changeType}
													disabled={disabled}
												/>
											)}
										</FormField>
									</div>
									<div className="min-w-0">
										<FormField
											control={control}
											name={`${base}.cognitiveLevel`}
											className="space-y-0 [&>label]:sr-only"
											label={QUIZ_STUDIO_MESSAGES.fields.cognitiveLevel}
										>
											{(field, fieldProps) => (
												<StudioSelect
													{...fieldProps}
													value={field.value}
													onValueChange={field.onChange}
													disabled={disabled}
													aria-label={
														QUIZ_STUDIO_MESSAGES.fields.cognitiveLevel
													}
													options={COGNITIVE_LEVEL_VALUES.map(
														(level) => ({ value: level, label: level }),
													)}
												/>
											)}
										</FormField>
									</div>
								</div>
							) : (
								<>
									<div className="flex flex-wrap items-center gap-2.5">
										<span
											aria-hidden="true"
											data-qtype={questionType}
											className="studio-type-dot shrink-0"
										/>
										<h2 className="type-h3 text-text-default">
											{localize(
												`Question ${questionIndex + 1}`,
												`Câu ${questionIndex + 1}`,
											)}{' '}
											·{' '}
											{QUIZ_STUDIO_MESSAGES.questionTypeLabels[questionType]}
										</h2>
									</div>
									<div className="flex flex-wrap items-center gap-2">
										<div
											ref={typePicker}
											data-question-type=""
											className="mr-auto"
										>
											<FormField
												control={control}
												name={`${base}.questionType`}
												className={
													studioActions
														? 'space-y-0 [&>label]:sr-only'
														: phone
															? 'space-y-0 [&>label]:sr-only'
															: 'space-y-1'
												}
												label={
													studioActions
														? QUIZ_STUDIO_MESSAGES.fields.questionType
														: localize(
																'Question type (6 types)',
																desktop
																	? 'Loại câu hỏi (6 loại BE)'
																	: 'Loại câu (6 loại BE)',
															)
												}
											>
												{(field, fieldProps) => (
													<QuestionTypePicker
														copilot={false}
														bank={!studioActions}
														{...fieldProps}
														value={field.value}
														onChange={changeType}
														disabled={disabled}
													/>
												)}
											</FormField>
										</div>
										{!studioActions && !phone && (
											<div className="min-w-0">
												<FormField
													control={control}
													name={`${base}.cognitiveLevel`}
													label={
														QUIZ_STUDIO_MESSAGES.fields.cognitiveLevel
													}
												>
													{(field, fieldProps) => (
														<StudioSelect
															{...fieldProps}
															value={field.value}
															onValueChange={field.onChange}
															disabled={disabled}
															aria-label={
																QUIZ_STUDIO_MESSAGES.fields
																	.cognitiveLevel
															}
															options={COGNITIVE_LEVEL_VALUES.map(
																(level) => ({
																	value: level,
																	label: level,
																}),
															)}
														/>
													)}
												</FormField>
											</div>
										)}
										{desktopBank && (
											<QuestionAdvancedOptionsContainer
												{...settingsProps}
												fieldOnly="topic"
											/>
										)}
										<div className="studio-metadata">
											<span>Q-{questionIndex + 1}</span>
											<span>
												{points ?? 0} {localize('pts', 'điểm')}
											</span>
											{difficultyLabel && <span>{difficultyLabel}</span>}
											{subjectName && (
												<span className="sr-only">{subjectName}</span>
											)}
										</div>
									</div>
								</>
							)}
						</header>

						<div className="@container min-w-0 space-y-5">
							<section className="space-y-2">
								<div className="flex flex-wrap items-center justify-between gap-2">
									<p className="text-[13px] font-semibold text-[var(--studio-ink)]">
										{copilotDesktop ? null : studioActions ? (
											<>1. {QUIZ_STUDIO_MESSAGES.fields.questionText}</>
										) : (
											<span className="hidden lg:inline">
												{localize(
													'Question content (supports PlainText / MarkdownLatex)',
													'Nội dung câu hỏi (hỗ trợ PlainText / MarkdownLatex)',
												)}
											</span>
										)}
									</p>
									{studioActions && !copilotDesktop && !isFill && (
										<StudioFormatBar
											disabled={disabled}
											insert={insertFormat}
											media={mediaField}
											onMedia={setMediaField}
										/>
									)}
								</div>
								{mediaField && !isFill && (
									<label className="grid gap-2 text-sm">
										{mediaField === 'imageUrl'
											? localize('Image URL', 'Đường dẫn ảnh')
											: localize('Audio URL', 'Liên kết âm thanh')}
										<input
											key={mediaField}
											disabled={disabled}
											className="studio-select w-full"
											type="url"
											placeholder="https://"
											{...form.register(`${base}.${mediaField}`, {
												setValueAs: (value) => value?.trim() || null,
											})}
										/>
									</label>
								)}
								<div className="min-w-0">
									<FormField
										control={control}
										name={`${base}.text`}
										className="space-y-1.5 [&>label]:sr-only"
										label={QUIZ_STUDIO_MESSAGES.fields.questionText}
										validationMessage={promptError}
									>
										{(field, fieldProps) =>
											isFill ? (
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
												<div className="studio-composer">
													<textarea
														rows={6}
														className="studio-prompt"
														{...field}
														{...fieldProps}
														ref={(element) => {
															promptRef.current = element;
															field.ref(element);
														}}
														placeholder={
															QUIZ_STUDIO_MESSAGES.fields
																.questionTextPlaceholder
														}
														disabled={disabled}
													/>
													{field.value &&
														contentFormat === 'MarkdownLatex' && (
															<div
																aria-hidden="true"
																className="studio-rendered studio-stem"
															>
																<StudioContent
																	question={{
																		text: field.value,
																		contentFormat,
																	}}
																/>
															</div>
														)}
												</div>
											)
										}
									</FormField>
								</div>
							</section>
							{(desktopBank || (!studioActions && phone)) && (
								<QuestionAdvancedOptionsContainer
									{...settingsProps}
									fieldOnly="explanation"
								/>
							)}

							<section className="space-y-2">
								<p className="text-[13px] font-semibold text-[var(--studio-ink)]">
									2. {localize('Answer options', 'Các phương án trả lời')}
								</p>
								<fieldset
									ref={choiceGroup}
									aria-describedby={groupDescription}
									className={
										studioActions &&
										groupDescription &&
										!answerErrors.some(({ targets }) => targets.length)
											? 'min-w-0 space-y-2.5 rounded-[var(--studio-radius-md)] ring-1 ring-[var(--studio-error)] ring-offset-4 ring-offset-[var(--studio-surface)]'
											: 'min-w-0 space-y-2.5'
									}
								>
									<legend
										className={
											isChoice || isMatching
												? 'sr-only'
												: 'mb-2 text-sm font-semibold text-[var(--studio-ink)]'
										}
									>
										{QUIZ_STUDIO_MESSAGES.answerHints[questionType]}
									</legend>

									{choiceError && (
										<p
											data-field-error=""
											id={choiceErrorId}
											role="alert"
											className="text-sm font-semibold text-danger"
										>
											{choiceError}
										</p>
									)}
									{isChoice ? (
										<>
											<ChoiceAnswersView
												rows={answersArray.fields.map((row, index) => ({
													id: row.id,
													error: rowError(index),
													text: renderAnswerText(index, row.explanation),
													control: renderKey(
														index,
														QUIZ_STUDIO_MESSAGES.choice.correct(
															optionLetter(index),
														),
													),
												}))}
												disabled={disabled}
												onMove={moveAnswer}
												onRemove={
													canRemoveRow ? requestChoiceRemoval : undefined
												}
											/>
											<span className="sr-only" role="status">
												{moveNotice}
											</span>
										</>
									) : questionType === 'TrueFalse' ? (
										<TrueFalseAnswersView
											rows={answersArray.fields}
											disabled={disabled}
											renderRadio={renderKey}
											onReplace={() =>
												setPending({
													plan: {
														next: 'TrueFalse',
														losses: ['replace'],
														choices: [],
													},
													snapshot: JSON.stringify(form.getValues(base)),
												})
											}
										/>
									) : isFill ? (
										<>
											<label className="flex items-center gap-2 text-sm">
												<input
													type="checkbox"
													disabled={disabled}
													checked={!!codeInput}
													onChange={(e) => {
														form.setValue(
															`${base}.codeInput`,
															e.target.checked,
															{ shouldDirty: true },
														);
														if (e.target.checked)
															form.setValue(
																`${base}.caseSensitive`,
																true,
																{ shouldDirty: true },
															);
													}}
												/>
												{localize(
													'Code input (compare text without execution)',
													'Code (so khớp văn bản, không chạy mã)',
												)}
											</label>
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
															render={({ field }) =>
																field.value ? (
																	<></>
																) : (
																	<div className="text-sm text-text-secondary">
																		<p>
																			{
																				QUIZ_STUDIO_MESSAGES
																					.blank.inactive
																			}
																		</p>
																		<button
																			type="button"
																			disabled={disabled}
																			className="studio-btn min-h-11"
																			onClick={() =>
																				field.onChange(true)
																			}
																		>
																			{
																				QUIZ_STUDIO_MESSAGES
																					.blank.accept
																			}
																		</button>
																	</div>
																)
															}
														/>
													),
												}))}
											/>
											<span className="sr-only" role="status">
												{moveNotice}
											</span>
										</>
									) : isMatching ? (
										<>
											<MatchingAnswersView
												onSwap={(from, to) => {
													const left =
														`${base}.answers.${from}.matchText` as const;
													const right =
														`${base}.answers.${to}.matchText` as const;
													const previous = form.getValues(left);
													form.setValue(left, form.getValues(right), {
														shouldDirty: true,
													});
													form.setValue(right, previous, {
														shouldDirty: true,
													});
													setMoveNotice(
														QUIZ_STUDIO_MESSAGES.swapNotice(
															from + 1,
															to + 1,
														),
													);
												}}
												disabled={disabled}
												onMove={moveAnswer}
												onRemove={canRemoveRow ? removeAnswer : undefined}
												rows={answersArray.fields.map((row, index) => ({
													id: row.id,
													error: rowError(index),
													left: renderAnswerText(index, row.explanation),
													right: (
														<Controller
															control={control}
															name={`${base}.answers.${index}.matchText`}
															render={({ field }) => (
																<input
																	{...field}
																	disabled={disabled}
																	maxLength={500}
																	className="studio-select min-h-11 min-w-0 w-full"
																	aria-label={matching.right(
																		index + 1,
																	)}
																	aria-invalid={
																		!!answerDescription(
																			index,
																			'matchText',
																		) || undefined
																	}
																	aria-describedby={answerDescription(
																		index,
																		'matchText',
																	)}
																	placeholder={
																		QUIZ_STUDIO_MESSAGES.fields
																			.matchRightPlaceholder
																	}
																	onKeyDown={(event) => {
																		if (
																			(isFill && codeInput) ||
																			event.key !== 'Enter' ||
																			event.nativeEvent
																				.isComposing
																		)
																			return;
																		event.preventDefault();
																		if (
																			index + 1 ===
																			answersArray.fields
																				.length
																		) {
																			answersArray.append(
																				createEmptyAnswer(),
																				{
																					shouldFocus:
																						false,
																				},
																			);
																		}
																		focusAnswer(index + 1);
																	}}
																/>
															)}
														/>
													),
												}))}
											/>
											<span className="sr-only" role="status">
												{moveNotice}
											</span>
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
											<span role="status" className="sr-only">
												{moveNotice}
											</span>
										</>
									) : null}
									{answerErrors.length > 0 && (
										<div
											data-field-error=""
											id={`${idPrefix}-errors`}
											aria-live="polite"
										>
											{answerErrors.map(
												({ message, targets }, index) =>
													(!perRow || !targets.length) &&
													message !==
														QUIZ_STUDIO_MESSAGES.blankExplanation && (
														<p
															key={issueId(index)}
															id={issueId(index)}
															className="wrap-anywhere text-sm text-danger"
														>
															{publishErrorLabel(message)}
														</p>
													),
											)}
										</div>
									)}
									<div className="flex flex-wrap items-center gap-3">
										{canAddRows && (
											<button
												type="button"
												className="studio-btn min-h-11 gap-1.5 rounded-[var(--studio-radius-sm)] border border-[var(--studio-border-strong)] bg-[var(--studio-surface)] px-3 text-xs font-medium text-[var(--studio-ink)] shadow-none hover:border-[var(--studio-accent-bright)] hover:bg-[var(--studio-hover)] lg:pointer-fine:min-h-7"
												aria-label={
													isChoice
														? QUIZ_STUDIO_MESSAGES.choice.add
														: QUIZ_STUDIO_MESSAGES.addAnswerByType[
																questionType
															]
												}
												disabled={disabled}
												onClick={() =>
													answersArray.append(
														createEmptyAnswer({
															isCorrect:
																questionType === 'FillInTheBlank',
														}),
														{
															focusName: `${base}.answers.${answersArray.fields.length}.text`,
														},
													)
												}
											>
												<Plus className="size-3.5" aria-hidden="true" />
												<span>
													{isChoice
														? QUIZ_STUDIO_MESSAGES.choice.add
														: QUIZ_STUDIO_MESSAGES.addAnswerByType[
																questionType
															]}
												</span>
											</button>
										)}
										{questionType === 'FillInTheBlank' && (
											<Controller
												control={control}
												name={`${base}.caseSensitive`}
												render={({ field }) => (
													<div className="flex min-h-11 w-full items-center gap-3 border-t border-[var(--studio-border)] pt-3">
														<input
															type="checkbox"
															className="size-4 accent-[var(--studio-accent)]"
															id={`${idPrefix}-case-sensitive`}
															checked={field.value}
															onChange={field.onChange}
															disabled={disabled}
														/>
														<label
															className="min-h-11 cursor-pointer text-sm text-[var(--studio-ink)]"
															htmlFor={`${idPrefix}-case-sensitive`}
														>
															{
																QUIZ_STUDIO_MESSAGES.fields
																	.caseSensitive
															}
														</label>
													</div>
												)}
											/>
										)}
										{PARTIAL_CREDIT_TYPES.includes(questionType) && (
											<Controller
												control={control}
												name={`${base}.allowPartialCredit`}
												render={({ field }) => (
													<div className="flex min-h-11 w-full flex-wrap items-center gap-x-3 border-t border-[var(--studio-border)] pt-3 pb-1">
														<input
															type="checkbox"
															className="size-4 accent-[var(--studio-accent)]"
															id={`${idPrefix}-partial-credit`}
															aria-describedby={`${idPrefix}-partial-hint`}
															checked={field.value}
															onChange={field.onChange}
															disabled={disabled}
														/>
														<label
															className="min-h-11 cursor-pointer text-sm text-[var(--studio-ink)]"
															htmlFor={`${idPrefix}-partial-credit`}
														>
															{
																QUIZ_STUDIO_MESSAGES.fields
																	.allowPartialCredit
															}
														</label>
														<p
															id={`${idPrefix}-partial-hint`}
															className="basis-full text-[13px] leading-relaxed text-[var(--studio-ink-muted)]"
														>
															{isMatching
																? matching.partialHint
																: isOrdering
																	? QUIZ_STUDIO_MESSAGES.ordering
																			.partialHint
																	: QUIZ_STUDIO_MESSAGES.choice
																			.partialHint}
														</p>
													</div>
												)}
											/>
										)}
									</div>
								</fieldset>
							</section>
							<section className="studio-disclosure">
								<button
									type="button"
									className="studio-btn min-h-9 gap-1 px-0 text-[13px] shadow-none"
									aria-label={QUIZ_STUDIO_MESSAGES.questionSettings}
									aria-expanded={showAdvanced}
									aria-controls={advancedRegionId}
									aria-disabled={hasAdvancedError}
									onClick={() => {
										if (!hasAdvancedError) setIsAdvancedOpen((open) => !open);
									}}
								>
									<ChevronDown
										aria-hidden="true"
										className={
											showAdvanced
												? 'transition-transform duration-150'
												: '-rotate-90 transition-transform duration-150'
										}
									/>
									<span>3. {QUIZ_STUDIO_MESSAGES.questionSettings}</span>
								</button>
								<div
									id={advancedRegionId}
									hidden={!showAdvanced}
									onFocusCapture={() => setIsAdvancedOpen(true)}
									className="pt-2"
								>
									<QuestionAdvancedOptionsContainer {...settingsProps} />
								</div>
							</section>
						</div>
					</div>
				</div>
				{studioActions && (
					<footer className="studio-question-foot flex shrink-0 flex-wrap items-center justify-between gap-2 border-t border-[var(--studio-border)] bg-[var(--studio-bg)] px-4 py-2.5 md:px-6">
						<div className="flex items-center gap-2">
							{studioActions.count > 1 && (
								<div className="lg:hidden lg:pointer-coarse:block">
									<RowActions
										ariaLabel={QUIZ_STUDIO_MESSAGES.questionActions}
										disabled={disabled}
										className="size-11 md:size-11"
										items={[
											{
												key: 'up',
												label: QUIZ_STUDIO_MESSAGES.fields.moveUp,
												icon: ArrowUp,
												disabled: questionIndex === 0,
												onSelect: () =>
													studioActions.move(
														questionIndex,
														questionIndex - 1,
													),
											},
											{
												key: 'down',
												label: QUIZ_STUDIO_MESSAGES.fields.moveDown,
												icon: ArrowDown,
												disabled: questionIndex === studioActions.count - 1,
												onSelect: () =>
													studioActions.move(
														questionIndex,
														questionIndex + 1,
													),
											},
										]}
									/>
								</div>
							)}
						</div>
						<div className="flex flex-wrap items-center gap-2">
							<button
								type="button"
								disabled={disabled}
								onClick={studioActions.duplicate}
								className="studio-btn min-h-11 gap-1.5 rounded-[var(--studio-radius-sm)] px-3 text-xs font-medium text-[var(--studio-ink-muted)] shadow-none hover:bg-[var(--studio-hover)] hover:text-[var(--studio-ink)] lg:pointer-fine:min-h-7"
							>
								<Copy className="size-3.5" aria-hidden="true" />
								{QUIZ_STUDIO_MESSAGES.duplicateQuestion}
							</button>
							{canRemove && (
								<button
									type="button"
									disabled={disabled}
									aria-label={QUIZ_STUDIO_MESSAGES.removeQuestionButton}
									onClick={onRemove}
									className="studio-btn min-h-11 gap-1.5 rounded-[var(--studio-radius-sm)] px-3 text-xs font-medium text-[var(--studio-error)] shadow-none hover:bg-[var(--studio-error-soft)] lg:pointer-fine:min-h-7"
								>
									<Trash2 className="size-3.5" aria-hidden="true" />
									{localize('Delete', 'Xóa')}
								</button>
							)}
						</div>
					</footer>
				)}
			</div>
		</div>
	);
});
