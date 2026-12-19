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
} from '../configurations/quiz-studio.schema';

const NO_TOPIC = 'none';

export interface QuestionAdvancedOptionsContainerProps {
	id: string;
	issues?: Record<string, string>;
	form: UseFormReturn<QuizStudioFormValues>;
	questionIndex: number;
	topics: TopicResponse[];
	disabled: boolean;
}

export function QuestionAdvancedOptionsContainer({
	id,
	issues,
	form,
	questionIndex,
	topics,
	disabled,
}: QuestionAdvancedOptionsContainerProps) {
	const { control } = form;
	const issueProps = (name: string, describedBy?: string) => issues?.[name]
		? {
			'aria-invalid': true,
			'aria-describedby': [describedBy, `${id}-${name}-issue`].filter(Boolean).join(' '),
		}
		: {};
	const base = `questions.${questionIndex}` as const;
	return (
		<aside
			id={id}
			aria-label={QUIZ_STUDIO_MESSAGES.questionSettings}
			className="grid min-w-0 grid-cols-1 gap-4 @lg:grid-cols-2"
		>
			{issues && (
				<div className="text-sm text-danger @lg:col-span-2" role="alert">
					{Object.entries(issues).map(([name, message]) => (
						<p key={name} id={`${id}-${name}-issue`}>{message}</p>
					))}
				</div>
			)}
			<FormField
				control={control}
				name={`${base}.points`}
				label={QUIZ_STUDIO_MESSAGES.fields.points}
			>
				{(field, fieldProps) => (
					<Input
						{...field}
						{...fieldProps}
						{...issueProps('points', fieldProps['aria-describedby'])}
						type="number"
						min={1}
						disabled={disabled}
					/>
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
						disabled={disabled || (topics.length === 0 && field.value == null)}
					>
						<SelectTrigger
							ref={field.ref}
							{...fieldProps}
							{...issueProps('topicId', fieldProps['aria-describedby'])}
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
							ref={field.ref}
							{...fieldProps}
							{...issueProps('cognitiveLevel', fieldProps['aria-describedby'])}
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
						{...issueProps('timeLimitSeconds', fieldProps['aria-describedby'])}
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
				className="@lg:col-span-2"
				name={`${base}.audioUrl`}
				label={QUIZ_STUDIO_MESSAGES.fields.audioUrl}
			>
				{(field, fieldProps) => (
					<Input
						{...field}
						{...fieldProps}
						{...issueProps('audioUrl', fieldProps['aria-describedby'])}
						value={field.value ?? ''}
						type="url"
						placeholder={QUIZ_STUDIO_MESSAGES.fields.audioUrlPlaceholder}
						disabled={disabled}
					/>
				)}
			</FormField>
			<FormField
				control={control}
				className="@lg:col-span-2"
				name={`${base}.explanation`}
				label={QUIZ_STUDIO_MESSAGES.fields.explanation}
			>
				{(field, fieldProps) => (
					<Textarea
						{...field}
						{...fieldProps}
						{...issueProps('explanation', fieldProps['aria-describedby'])}
						value={field.value ?? ''}
						disabled={disabled}
					/>
				)}
			</FormField>
		</aside>
	);
}
