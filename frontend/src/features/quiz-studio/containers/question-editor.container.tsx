import { UI_MESSAGES } from '@/shared/ui/ui-messages.const';
import { IconButton } from '@/shared/ui/icon-button';
import { memo, useEffect, useRef, useState } from 'react';
import {
	Controller,
	type UseFormReturn,
	useFieldArray,
	useFormState,
	useWatch,
} from 'react-hook-form';
import type { TopicResponse } from '@/features/curriculum';
import { FormField } from '@/shared/forms/form-field';
import { ArrowDown, ArrowUp, Check, ChevronDown, GripVertical, Plus, Trash2 } from '@/shared/icons';
import { cn } from '@/lib/cn';
import { Button } from '@/shared/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/shared/ui/card';
import { Checkbox } from '@/shared/ui/checkbox';
import { Input } from '@/shared/ui/input';
import { Label } from '@/shared/ui/label';
import { QUIZ_STUDIO_MESSAGES } from '../configurations/messages.const';
import type { QuizStudioFormValues, StudioQuestionValues } from '../configurations/quiz-studio.schema';
import {
	answersForTypeChange,
	createEmptyAnswer,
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

const DEFAULT_COGNITIVE_LEVEL = 'Understand';

export interface QuestionEditorContainerProps {
	questionIndex: number;
	answerErrors?: string[];
	choiceError?: string;
	onChoiceChange?: () => void;
	initiallyExpanded?: boolean;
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
	onChoiceChange,
	initiallyExpanded = true,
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
	const idPrefix = `studio-q${questionIndex}`;
	const [topicId, cognitiveLevel, timeLimitSeconds, audioUrl] = useWatch({
		control,
		name: [
			`${base}.topicId`,
			`${base}.cognitiveLevel`,
			`${base}.timeLimitSeconds`,
			`${base}.audioUrl`,
		],
	});
	const { errors } = useFormState({ control, name: `${base}` });
	const questionErrors = errors.questions?.[questionIndex];
	const hasAdvancedError = Boolean(
		questionErrors?.points ||
			questionErrors?.questionType ||
			questionErrors?.topicId ||
			questionErrors?.cognitiveLevel ||
			questionErrors?.timeLimitSeconds ||
			questionErrors?.audioUrl,
	);
	const advancedSetCount = [
		topicId != null,
		cognitiveLevel !== DEFAULT_COGNITIVE_LEVEL,
		timeLimitSeconds != null,
		Boolean(audioUrl),
	].filter(Boolean).length;
	const choiceGroup = useRef<HTMLFieldSetElement>(null);
	const choiceErrorId = `${idPrefix}-choice-error`;
	const { submitCount } = useFormState({ control });
	useEffect(() => {
		if (!choiceError) return;
		const first = choiceGroup.current?.querySelector<HTMLButtonElement>('button[aria-pressed]');
		first?.focus({ preventScroll: true });
		first?.scrollIntoView?.({ block: 'center' });
	}, [choiceError, submitCount]);

	// Field errors always reveal hidden settings.
	const [isAdvancedOpen, setIsAdvancedOpen] = useState(initiallyExpanded);
	const showAdvanced = isAdvancedOpen || hasAdvancedError;
	const advancedRegionId = `${idPrefix}-more-options`;

	const isExclusive = EXCLUSIVE_CORRECT_TYPES.includes(questionType);
	const [dragging, setDragging] = useState<number>();
	const showCorrect =
		questionType !== 'FillInTheBlank' &&
		questionType !== 'Matching' &&
		questionType !== 'Ordering';
	const canAddRows = questionType !== 'TrueFalse';
	const canRemoveRow = canAddRows && answersArray.fields.length > MIN_ROWS[questionType];

	const changeType = (next: StudioQuestionType) => {
		onChoiceChange?.();
		form.setValue(`${base}.questionType`, next, { shouldDirty: true });
		const answers = form.getValues(`${base}.answers`);
		// Accepted fill-ins have implicit flags, not an author-selected choice.
		const source = showCorrect ? answers : answers.map((a) => ({ ...a, isCorrect: false }));
		answersArray.replace(answersForTypeChange(source, next));
	};

	const markCorrect = (answerIndex: number, checked: boolean) => {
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
			? QUIZ_STUDIO_MESSAGES.fields.acceptedAnswer
			: questionType === 'Matching'
				? QUIZ_STUDIO_MESSAGES.fields.matchLeft
				: questionType === 'Ordering'
					? QUIZ_STUDIO_MESSAGES.fields.orderItem(answerIndex + 1)
					: QUIZ_STUDIO_MESSAGES.fields.answerText;

	const answerRows = answersArray.fields.map((ans, answerIndex) => (
		<div
			key={ans.id}
			className="group/answer flex items-center gap-2"
			onDragOver={(event) => {
				if (dragging != null && !disabled) event.preventDefault();
			}}
			onDrop={(event) => {
				if (dragging == null || disabled) return;
				event.preventDefault();
				answersArray.move(dragging, answerIndex);
				setDragging(undefined);
			}}
		>
			{showCorrect && (
				<Controller
					control={control}
					name={`${base}.answers.${answerIndex}.isCorrect`}
					render={({ field }) => (
						<IconButton
							type="button"
							className={cn('shrink-0 rounded-full border', field.value && 'border-success bg-success/10 text-success')}
							disabled={disabled}
							aria-pressed={field.value}
							label={`${QUIZ_STUDIO_MESSAGES.fields.correctAnswer} ${answerIndex + 1}`}
							onClick={() => markCorrect(answerIndex, !field.value)}
						>
							{field.value && <Check aria-hidden="true" />}
						</IconButton>
					)}
				/>
			)}
			{canAddRows && (
				<span
					draggable={!disabled}
					onDragStart={(event) => {
						event.dataTransfer.setData('application/x-quizmate-answer', ans.id);
						setDragging(answerIndex);
					}}
					onDragEnd={() => setDragging(undefined)}
					className="flex shrink-0 cursor-grab items-center text-sm text-text-muted"
				>
					<GripVertical aria-hidden="true" className="size-4 [@media(hover:hover)]:opacity-0 group-hover/answer:opacity-100 group-focus-within/answer:opacity-100" />
					{questionType === 'Ordering' && answerIndex + 1}
				</span>
			)}
			<Controller
				control={control}
				name={`${base}.answers.${answerIndex}.text`}
				render={({ field }) => (
					<Input
						{...field}
						id={`${idPrefix}-a${answerIndex}`}
						aria-label={answerLabel(answerIndex)}
						readOnly={questionType === 'TrueFalse'}
						placeholder={answerPlaceholder}
						onKeyDown={(event) => {
							if (event.key !== 'Enter' || event.nativeEvent.isComposing) return;
							event.preventDefault();
							if (!canAddRows) return;
							answersArray.insert(
								answerIndex + 1,
								createEmptyAnswer({ isCorrect: questionType === 'FillInTheBlank' }),
								{ focusName: `${base}.answers.${answerIndex + 1}.text` },
							);
						}}
						disabled={disabled}
					/>
				)}
			/>
			{questionType === 'Matching' && (
				<Controller
					control={control}
					name={`${base}.answers.${answerIndex}.matchText`}
					render={({ field }) => (
						<Input
							{...field}
							aria-label={`${QUIZ_STUDIO_MESSAGES.fields.matchRight} ${answerIndex + 1}`}
							placeholder={QUIZ_STUDIO_MESSAGES.fields.matchRightPlaceholder}
							disabled={disabled}
						/>
					)}
				/>
			)}
			{questionType === 'Ordering' && (
				<>
					<IconButton
						type="button"
						disabled={disabled || answerIndex === 0}
						disabledReason={disabled ? undefined : UI_MESSAGES.firstItem}
						label={QUIZ_STUDIO_MESSAGES.fields.moveUp}
						onClick={() => answersArray.move(answerIndex, answerIndex - 1)}
					>
						<ArrowUp className="h-4 w-4" aria-hidden="true" />
					</IconButton>
					<IconButton
						type="button"
						disabled={disabled || answerIndex === answersArray.fields.length - 1}
						disabledReason={disabled ? undefined : UI_MESSAGES.lastItem}
						label={QUIZ_STUDIO_MESSAGES.fields.moveDown}
						onClick={() => answersArray.move(answerIndex, answerIndex + 1)}
					>
						<ArrowDown className="h-4 w-4" aria-hidden="true" />
					</IconButton>
				</>
			)}
			{canRemoveRow && (
				<IconButton
					type="button"
					disabled={disabled}
					className="[@media(hover:hover)]:opacity-0 group-hover/answer:opacity-100 group-focus-within/answer:opacity-100"
					label={QUIZ_STUDIO_MESSAGES.removeAnswerButton}
					onClick={() => answersArray.remove(answerIndex)}
				>
					<Trash2 className="h-4 w-4 text-text-muted" aria-hidden="true" />
				</IconButton>
			)}
		</div>
	));

	return (
		<div
			id={`studio-question-${questionIndex}`}
			className={cn('grid min-w-0 items-start gap-4', showAdvanced && '@2xl:grid-cols-[minmax(0,1fr)_260px]')}
		>
			<Card className="min-w-0 border-border-default bg-surface">
				<CardHeader className="flex flex-row flex-wrap items-center justify-between gap-1 space-y-0 pb-3">
					<CardTitle className="text-base text-text-primary">
						{QUIZ_STUDIO_MESSAGES.fields.questionText} {questionIndex + 1}
					</CardTitle>
					<Button
						variant="ghost"
						size="sm"
						className="ml-auto min-h-11"
						aria-expanded={showAdvanced}
						aria-controls={advancedRegionId}
						onClick={() => setIsAdvancedOpen((open) => !open)}
						disabled={hasAdvancedError}
					>
						<ChevronDown aria-hidden="true" className={showAdvanced ? '' : '-rotate-90'} />
						{QUIZ_STUDIO_MESSAGES.questionSettings}
						{!showAdvanced && advancedSetCount > 0 && ' (' + advancedSetCount + ')'}
					</Button>
					{canRemove && (
						<IconButton
							type="button"
							disabled={disabled}
							label={QUIZ_STUDIO_MESSAGES.removeQuestionButton}
							onClick={onRemove}
							className="text-danger hover:text-danger-hover"
						>
							<Trash2 className="h-4 w-4" aria-hidden="true" />
						</IconButton>
					)}
				</CardHeader>

				<CardContent className="@container space-y-4">
					<div className="min-w-0">
						<FormField
							control={control}
							name={`${base}.text`}
							label={QUIZ_STUDIO_MESSAGES.fields.questionText}
						>
							{(field, fieldProps) => (
								<Input
									{...field}
									{...fieldProps}
									placeholder={QUIZ_STUDIO_MESSAGES.fields.questionTextPlaceholder}
									disabled={disabled}
								/>
							)}
						</FormField>

					</div>

					<fieldset ref={choiceGroup} aria-describedby={choiceError ? choiceErrorId : undefined} className="space-y-2">
						<legend className="text-sm text-text-secondary">
							{QUIZ_STUDIO_MESSAGES.answerHints[questionType]}
						</legend>

						{choiceError && (
							<p id={choiceErrorId} role="alert" className="text-sm font-semibold text-danger">
								{choiceError}
							</p>
						)}
						{answerRows}
						{answerErrors.map((message) => (
							<p key={message} className="text-sm text-danger">{message}</p>
						))}
						<div className="flex flex-wrap items-center gap-4 pt-1">
							{canAddRows && (
								<Button
									type="button"
									variant="outline"
									size="sm"
									disabled={disabled}
									onClick={() =>
										answersArray.append(
											createEmptyAnswer({
												isCorrect: questionType === 'FillInTheBlank',
											}),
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
										<div className="flex items-center gap-2">
											<Checkbox
												id={`${idPrefix}-case-sensitive`}
												checked={field.value}
												onCheckedChange={(checked) =>
													field.onChange(Boolean(checked))
												}
												disabled={disabled}
											/>
											<Label htmlFor={`${idPrefix}-case-sensitive`}>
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
										<div className="flex items-center gap-2">
											<Checkbox
												id={`${idPrefix}-partial-credit`}
												checked={field.value}
												onCheckedChange={(checked) =>
													field.onChange(Boolean(checked))
												}
												disabled={disabled}
											/>
											<Label htmlFor={`${idPrefix}-partial-credit`}>
												{QUIZ_STUDIO_MESSAGES.fields.allowPartialCredit}
											</Label>
										</div>
									)}
								/>
							)}
						</div>
					</fieldset>
				</CardContent>
			</Card>
			{showAdvanced && (
				<QuestionAdvancedOptionsContainer
					id={advancedRegionId}
					form={form}
					questionIndex={questionIndex}
					topics={topics}
					disabled={disabled}
					onTypeChange={changeType}
				/>
			)}
		</div>
	);
});
