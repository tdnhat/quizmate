import type { UseFormReturn } from 'react-hook-form';
import type { TopicResponse } from '@/features/curriculum';
import { FormField } from '@/shared/forms/form-field';
import { Input } from '@/shared/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/shared/ui/select';
import { Textarea } from '@/shared/ui/textarea';
import { QUIZ_STUDIO_MESSAGES } from '../configurations/messages.const';
import {
	COGNITIVE_LEVEL_VALUES,
	type QuizStudioFormValues,
	type StudioQuestionValues,
} from '../configurations/quiz-studio.schema';

type StudioQuestionType = StudioQuestionValues['questionType'];

const QUESTION_TYPE_OPTIONS = Object.keys(
	QUIZ_STUDIO_MESSAGES.questionTypeLabels,
) as StudioQuestionType[];

const NO_TOPIC = 'none';

export interface QuestionAdvancedOptionsContainerProps {
	id: string;
	form: UseFormReturn<QuizStudioFormValues>;
	questionIndex: number;
	topics: TopicResponse[];
	disabled: boolean;
	/** Changing the type also reshapes the answer rows, which the editor owns. */
	onTypeChange: (type: StudioQuestionType) => void;
}

/** The side panel of one question: type, points, topic, cognitive level, time limit, audio and explanation. */
export function QuestionAdvancedOptionsContainer({
	id,
	form,
	questionIndex,
	topics,
	disabled,
	onTypeChange,
}: QuestionAdvancedOptionsContainerProps) {
	const { control } = form;
	const base = `questions.${questionIndex}` as const;
	return (
		<aside
			id={id}
			aria-label={QUIZ_STUDIO_MESSAGES.questionSettings}
			className="min-w-0 space-y-4 rounded-lg border border-border-default bg-surface p-4"
		>
			<h3 className="font-semibold">{QUIZ_STUDIO_MESSAGES.questionSettings}</h3>
			<FormField
				control={control}
				name={`${base}.questionType`}
				label={QUIZ_STUDIO_MESSAGES.fields.questionType}
			>
				{(field, fieldProps) => (
					<Select
						value={field.value}
						onValueChange={(value) => onTypeChange(value as StudioQuestionType)}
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
					<Input {...field} {...fieldProps} type="number" min={1} disabled={disabled} />
				)}
			</FormField>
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
					<Select value={field.value} onValueChange={field.onChange} disabled={disabled}>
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
			<FormField
				control={control}
				name={`${base}.explanation`}
				label={QUIZ_STUDIO_MESSAGES.fields.explanation}
			>
				{(field, fieldProps) => (
					<Textarea
						{...field}
						{...fieldProps}
						value={field.value ?? ''}
						disabled={disabled}
					/>
				)}
			</FormField>
		</aside>
	);
}
