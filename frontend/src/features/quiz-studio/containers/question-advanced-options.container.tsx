import { StudioSelect } from '../views/studio-select.view';
import { localize } from '@/lib/language';
import type { UseFormReturn } from 'react-hook-form';
import type { TopicResponse } from '@/features/curriculum';
import { FormField } from '@/shared/forms/form-field';
import { QUIZ_STUDIO_MESSAGES } from '../configurations/messages.const';
import {
	COGNITIVE_LEVEL_VALUES,
	type QuizStudioFormValues,
} from '../configurations/quiz-studio.schema';

const NO_TOPIC = 'none';

export interface QuestionAdvancedOptionsContainerProps {
	levelInHeader?: boolean;
	desktopBank?: boolean;
	inlineExplanation?: boolean;

	fieldOnly?: 'topic' | 'explanation';
	id: string;
	issues?: Record<string, string>;
	form: UseFormReturn<QuizStudioFormValues>;
	questionIndex: number;
	topics: TopicResponse[];
	disabled: boolean;
}

export function QuestionAdvancedOptionsContainer({
	levelInHeader,
	desktopBank,
	inlineExplanation,
	fieldOnly,
	id,
	issues,
	form,
	questionIndex,
	topics,
	disabled,
}: QuestionAdvancedOptionsContainerProps) {
	const { control } = form;
	const issueProps = (name: string, describedBy?: string) =>
		issues?.[name]
			? {
					'aria-invalid': true,
					'aria-describedby': [describedBy, `${id}-${name}-issue`]
						.filter(Boolean)
						.join(' '),
				}
			: {};
	const base = `questions.${questionIndex}` as const;
	const topicField = (
		<FormField
			control={control}
			name={`${base}.topicId`}
			label={
				desktopBank
					? localize(
							'Topic (including custom topics)',
							'Chủ đề (bao gồm `api/topics/custom`)',
						)
					: QUIZ_STUDIO_MESSAGES.fields.questionTopic
			}
		>
			{(field, fieldProps) => (
				<StudioSelect
					value={field.value ? String(field.value) : NO_TOPIC}
					onValueChange={(value) =>
						field.onChange(value === NO_TOPIC ? null : Number(value))
					}
					disabled={disabled || (topics.length === 0 && field.value == null)}
					ref={field.ref}
					{...fieldProps}
					onBlur={field.onBlur}
					{...issueProps('topicId', fieldProps['aria-describedby'])}
					aria-label={
						desktopBank
							? localize(
									'Topic (including custom topics)',
									'Chủ đề (bao gồm `api/topics/custom`)',
								)
							: QUIZ_STUDIO_MESSAGES.fields.questionTopic
					}
					options={[
						{
							value: NO_TOPIC,
							label: QUIZ_STUDIO_MESSAGES.fields.questionTopicNone,
						},
						...topics.map((topic) => ({
							value: String(topic.id),
							label: topic.name,
						})),
					]}
				/>
			)}
		</FormField>
	);
	if (fieldOnly === 'topic') return topicField;
	const explanationField = (
		<FormField
			control={control}
			className="@sm:col-span-2"
			name={`${base}.explanation`}
			label={
				desktopBank
					? localize('Answer explanation', 'Giải thích đáp án')
					: QUIZ_STUDIO_MESSAGES.fields.explanation
			}
		>
			{(field, fieldProps) => (
				<textarea
					{...field}
					{...fieldProps}
					{...issueProps('explanation', fieldProps['aria-describedby'])}
					rows={2}
					placeholder={localize('Answer explanation...', 'Giải thích đáp án...')}
					value={field.value ?? ''}
					disabled={disabled}
				/>
			)}
		</FormField>
	);
	if (fieldOnly === 'explanation') return explanationField;
	return (
		<aside
			id={id}
			aria-label={QUIZ_STUDIO_MESSAGES.questionSettings}
			className="studio-advanced grid min-w-0 grid-cols-1 gap-4 pt-3 @sm:grid-cols-2"
		>
			<label>
				{localize('Outline title', 'Tiêu đề rút gọn')}
				<input
					className="studio-select w-full"
					disabled={disabled}
					maxLength={160}
					{...form.register(`${base}.outlineTitle`)}
				/>
			</label>
			<label>
				{localize('Section', 'Tên phần')}
				<input
					className="studio-select w-full"
					disabled={disabled}
					maxLength={160}
					{...form.register(`${base}.sectionName`)}
				/>
			</label>
			{issues && (
				<div
					data-field-error=""
					className="text-sm text-danger @sm:col-span-2"
					role="alert"
				>
					{Object.entries(issues).map(([name, message]) => (
						<p key={name} id={`${id}-${name}-issue`}>
							{message}
						</p>
					))}
				</div>
			)}
			<FormField
				control={control}
				name={`${base}.points`}
				label={QUIZ_STUDIO_MESSAGES.fields.points}
			>
				{(field, fieldProps) => (
					<input
						{...field}
						{...fieldProps}
						{...issueProps('points', fieldProps['aria-describedby'])}
						type="number"
						min={1}
						className="font-mono tabular-nums"
						disabled={disabled}
					/>
				)}
			</FormField>
			{!desktopBank && topicField}

			{!levelInHeader && (
				<FormField
					control={control}
					name={`${base}.cognitiveLevel`}
					label={QUIZ_STUDIO_MESSAGES.fields.cognitiveLevel}
				>
					{(field, fieldProps) => (
						<StudioSelect
							value={field.value}
							onValueChange={field.onChange}
							disabled={disabled}
							ref={field.ref}
							{...fieldProps}
							onBlur={field.onBlur}
							{...issueProps('cognitiveLevel', fieldProps['aria-describedby'])}
							aria-label={QUIZ_STUDIO_MESSAGES.fields.cognitiveLevel}
							options={COGNITIVE_LEVEL_VALUES.map((level) => ({
								value: level,
								label: QUIZ_STUDIO_MESSAGES.cognitiveLevelLabels[level],
							}))}
						/>
					)}
				</FormField>
			)}

			<FormField
				control={control}
				name={`${base}.timeLimitSeconds`}
				label={QUIZ_STUDIO_MESSAGES.fields.timeLimitSeconds}
			>
				{(field, fieldProps) => (
					<input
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
						className="font-mono tabular-nums"
						disabled={disabled}
					/>
				)}
			</FormField>
			<FormField
				control={control}
				className="@sm:col-span-2"
				name={`${base}.audioUrl`}
				label={QUIZ_STUDIO_MESSAGES.fields.audioUrl}
			>
				{(field, fieldProps) => (
					<input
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
			{!desktopBank && !inlineExplanation && explanationField}
		</aside>
	);
}
