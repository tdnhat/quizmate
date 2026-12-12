import { Controller, type UseFormReturn, useFieldArray, useWatch } from 'react-hook-form';
import type { TopicResponse } from '@/features/curriculum';
import { FormField } from '@/shared/forms/form-field';
import { ArrowDown, ArrowUp, Plus, Trash2 } from '@/shared/icons';
import { Button } from '@/shared/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/shared/ui/card';
import { Checkbox } from '@/shared/ui/checkbox';
import { Input } from '@/shared/ui/input';
import { Label } from '@/shared/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/shared/ui/select';
import { QUIZ_STUDIO_MESSAGES } from '../configurations/messages.const';
import {
	COGNITIVE_LEVEL_VALUES,
	type QuizStudioFormValues,
	type StudioQuestionValues,
} from '../configurations/quiz-studio.schema';
import {
	answersForTypeChange,
	createEmptyAnswer,
	EXCLUSIVE_CORRECT_TYPES,
	PARTIAL_CREDIT_TYPES,
} from '../mappers/quiz-studio-form.mapper';

type StudioQuestionType = StudioQuestionValues['questionType'];

const QUESTION_TYPE_OPTIONS = Object.keys(
	QUIZ_STUDIO_MESSAGES.questionTypeLabels,
) as StudioQuestionType[];

/** Fewest answer rows each type keeps; true/false is fixed at two. */
const MIN_ROWS: Record<StudioQuestionType, number> = {
	SingleChoice: 2,
	MultipleChoice: 2,
	TrueFalse: 2,
	FillInTheBlank: 1,
	Matching: 2,
	Ordering: 2,
};

const NO_TOPIC = 'none';

export interface QuestionEditorContainerProps {
	questionIndex: number;
	form: UseFormReturn<QuizStudioFormValues>;
	topics: TopicResponse[];
	disabled: boolean;
	canRemove: boolean;
	onRemove: () => void;
}

/** One question card: the shared fields, then the answer editor for its type. */
export function QuestionEditorContainer({
	questionIndex,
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

	const isExclusive = EXCLUSIVE_CORRECT_TYPES.includes(questionType);
	const showCorrect =
		questionType !== 'FillInTheBlank' &&
		questionType !== 'Matching' &&
		questionType !== 'Ordering';
	const canAddRows = questionType !== 'TrueFalse';
	const canRemoveRow = canAddRows && answersArray.fields.length > MIN_ROWS[questionType];

	const changeType = (next: StudioQuestionType) => {
		form.setValue(`${base}.questionType`, next, { shouldDirty: true });
		answersArray.replace(answersForTypeChange(form.getValues(`${base}.answers`), next));
	};

	const markCorrect = (answerIndex: number, checked: boolean) => {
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

	return (
		<Card id={`studio-question-${questionIndex}`} className="border-border-default bg-surface">
			<CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3">
				<CardTitle className="text-base text-text-primary">
					{QUIZ_STUDIO_MESSAGES.fields.questionText} {questionIndex + 1}
				</CardTitle>
				{canRemove && (
					<Button
						type="button"
						variant="ghost"
						size="icon"
						disabled={disabled}
						aria-label={QUIZ_STUDIO_MESSAGES.removeQuestionButton}
						onClick={onRemove}
						className="text-danger hover:text-danger-hover"
					>
						<Trash2 className="h-4 w-4" aria-hidden="true" />
					</Button>
				)}
			</CardHeader>

			<CardContent className="@container space-y-4">
				<div className="grid grid-cols-1 gap-4 @xl:grid-cols-[minmax(0,1fr)_180px_100px]">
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

					<FormField
						control={control}
						name={`${base}.questionType`}
						label={QUIZ_STUDIO_MESSAGES.fields.questionType}
					>
						{(field, fieldProps) => (
							<Select
								value={field.value}
								onValueChange={(value) => changeType(value as StudioQuestionType)}
								disabled={disabled}
							>
								<SelectTrigger
									id={fieldProps.id}
									aria-label={QUIZ_STUDIO_MESSAGES.fields.questionType}
								>
									<SelectValue />
								</SelectTrigger>
								<SelectContent>
									{QUESTION_TYPE_OPTIONS.map((type) => (
										<SelectItem key={type} value={type}>
											{QUIZ_STUDIO_MESSAGES.questionTypeLabels[type]}
										</SelectItem>
									))}
								</SelectContent>
							</Select>
						)}
					</FormField>

					<FormField
						control={control}
						name={`${base}.points`}
						label={QUIZ_STUDIO_MESSAGES.fields.points}
					>
						{(field, fieldProps) => (
							<Input
								{...field}
								{...fieldProps}
								type="number"
								min={1}
								disabled={disabled}
							/>
						)}
					</FormField>
				</div>

				<div className="grid grid-cols-1 gap-4 @xl:grid-cols-3">
					<FormField
						control={control}
						name={`${base}.topicId`}
						label={QUIZ_STUDIO_MESSAGES.fields.questionTopic}
					>
						{(field, fieldProps) => (
							<Select
								value={field.value ? String(field.value) : NO_TOPIC}
								onValueChange={(value) =>
									field.onChange(value === NO_TOPIC ? null : Number(value))
								}
								disabled={disabled || topics.length === 0}
							>
								<SelectTrigger
									id={fieldProps.id}
									aria-label={QUIZ_STUDIO_MESSAGES.fields.questionTopic}
								>
									<SelectValue />
								</SelectTrigger>
								<SelectContent>
									<SelectItem value={NO_TOPIC}>
										{QUIZ_STUDIO_MESSAGES.fields.questionTopicNone}
									</SelectItem>
									{topics.map((topic) => (
										<SelectItem key={topic.id} value={String(topic.id)}>
											{topic.name}
										</SelectItem>
									))}
								</SelectContent>
							</Select>
						)}
					</FormField>

					<FormField
						control={control}
						name={`${base}.cognitiveLevel`}
						label={QUIZ_STUDIO_MESSAGES.fields.cognitiveLevel}
					>
						{(field, fieldProps) => (
							<Select
								value={field.value}
								onValueChange={field.onChange}
								disabled={disabled}
							>
								<SelectTrigger
									id={fieldProps.id}
									aria-label={QUIZ_STUDIO_MESSAGES.fields.cognitiveLevel}
								>
									<SelectValue />
								</SelectTrigger>
								<SelectContent>
									{COGNITIVE_LEVEL_VALUES.map((level) => (
										<SelectItem key={level} value={level}>
											{QUIZ_STUDIO_MESSAGES.cognitiveLevelLabels[level]}
										</SelectItem>
									))}
								</SelectContent>
							</Select>
						)}
					</FormField>

					<FormField
						control={control}
						name={`${base}.timeLimitSeconds`}
						label={QUIZ_STUDIO_MESSAGES.fields.timeLimitSeconds}
					>
						{(field, fieldProps) => (
							<Input
								{...field}
								{...fieldProps}
								value={field.value ?? ''}
								onChange={(e) =>
									field.onChange(e.target.value ? Number(e.target.value) : null)
								}
								type="number"
								min={5}
								max={600}
								disabled={disabled}
							/>
						)}
					</FormField>
				</div>

				<FormField
					control={control}
					name={`${base}.audioUrl`}
					label={QUIZ_STUDIO_MESSAGES.fields.audioUrl}
				>
					{(field, fieldProps) => (
						<Input
							{...field}
							{...fieldProps}
							value={field.value ?? ''}
							type="url"
							placeholder={QUIZ_STUDIO_MESSAGES.fields.audioUrlPlaceholder}
							disabled={disabled}
						/>
					)}
				</FormField>

				<fieldset className="space-y-2">
					<legend className="text-sm text-text-secondary">
						{QUIZ_STUDIO_MESSAGES.answerHints[questionType]}
					</legend>

					{answersArray.fields.map((ans, answerIndex) => (
						<div key={ans.id} className="flex items-center gap-2">
							{showCorrect && (
								<Controller
									control={control}
									name={`${base}.answers.${answerIndex}.isCorrect`}
									render={({ field }) => (
										<Checkbox
											checked={field.value}
											onCheckedChange={(checked) =>
												markCorrect(answerIndex, Boolean(checked))
											}
											disabled={disabled}
											aria-label={`${QUIZ_STUDIO_MESSAGES.fields.correctAnswer} ${answerIndex + 1}`}
										/>
									)}
								/>
							)}
							{questionType === 'Ordering' && (
								<span className="w-6 shrink-0 text-center text-sm text-text-muted">
									{answerIndex + 1}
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
										placeholder={answerPlaceholder}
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
											placeholder={
												QUIZ_STUDIO_MESSAGES.fields.matchRightPlaceholder
											}
											disabled={disabled}
										/>
									)}
								/>
							)}
							{questionType === 'Ordering' && (
								<>
									<Button
										type="button"
										variant="ghost"
										size="icon"
										disabled={disabled || answerIndex === 0}
										aria-label={QUIZ_STUDIO_MESSAGES.fields.moveUp}
										onClick={() =>
											answersArray.move(answerIndex, answerIndex - 1)
										}
									>
										<ArrowUp className="h-4 w-4" aria-hidden="true" />
									</Button>
									<Button
										type="button"
										variant="ghost"
										size="icon"
										disabled={
											disabled ||
											answerIndex === answersArray.fields.length - 1
										}
										aria-label={QUIZ_STUDIO_MESSAGES.fields.moveDown}
										onClick={() =>
											answersArray.move(answerIndex, answerIndex + 1)
										}
									>
										<ArrowDown className="h-4 w-4" aria-hidden="true" />
									</Button>
								</>
							)}
							{canRemoveRow && (
								<Button
									type="button"
									variant="ghost"
									size="icon"
									disabled={disabled}
									aria-label={QUIZ_STUDIO_MESSAGES.removeAnswerButton}
									onClick={() => answersArray.remove(answerIndex)}
								>
									<Trash2
										className="h-4 w-4 text-text-muted"
										aria-hidden="true"
									/>
								</Button>
							)}
						</div>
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
	);
}
