import { Controller, type UseFormReturn, useFormState, useWatch } from 'react-hook-form';
import { publishErrorLabel } from '../configurations/publish-error-label';
import { type ServerPublishCheck, usePublishChecklist } from '../hooks/use-publish-checklist';
import { SubjectPickerContainer } from '@/features/curriculum';
import type { QuizResponse } from '@/features/quizzes';
import { FormField } from '@/shared/forms/form-field';
import { Input } from '@/shared/ui/input';
import { Label } from '@/shared/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/shared/ui/select';
import { TagInput } from '@/shared/ui/tag-input';
import { Textarea } from '@/shared/ui/textarea';
import { QUIZ_STUDIO_MESSAGES } from '../configurations/messages.const';
import { DIFFICULTY_VALUES, type QuizStudioFormValues } from '../configurations/quiz-studio.schema';
import { toEducationStageName } from '../mappers/quiz-studio-form.mapper';

export interface StudioSettingsPanelContainerProps {
	showErrors: boolean;
	serverCheck?: ServerPublishCheck;
	form: UseFormReturn<QuizStudioFormValues>;
	/** The saved draft, so the picker can name a subject or topic before its lists load. */
	savedDraft: QuizResponse | undefined;
	/** Changes when a whole new draft replaces the form, which remounts the subject picker. */
	pickerKey: string;
	disabled: boolean;
}

/** Quiz-level settings: subject and topic, difficulty, limits, description, and tags. */
export function StudioSettingsPanelContainer({
	form,
	savedDraft,
	pickerKey,
	disabled: busy,
	showErrors,
	serverCheck,
}: StudioSettingsPanelContainerProps) {
	const checklist = usePublishChecklist(form, serverCheck);
	const messageFor = (field: string) => {
		const issue = showErrors && checklist.find((error) => error.questionIndex === null && error.field === field);
		return issue ? publishErrorLabel(issue.message) : undefined;
	};
	const [subjectId, primaryTopicId] = useWatch({
		control: form.control,
		name: ['subjectId', 'primaryTopicId'],
	});
	const { errors } = useFormState({ control: form.control, name: 'subjectId' });
	return (
		<div className="@container min-h-0 min-w-0 flex-1 space-y-4 overflow-y-auto overscroll-contain p-5">
			<p className="text-sm text-text-secondary">{QUIZ_STUDIO_MESSAGES.requiredNote}</p>
			<SubjectPickerContainer
				requireGrade
				key={pickerKey}
				idPrefix="studio"
				savedSubjectName={
					savedDraft?.subjectId === subjectId ? savedDraft.subjectName : undefined
				}
				savedTopicName={
					savedDraft?.primaryTopicId === primaryTopicId
						? savedDraft.primaryTopicName
						: undefined
				}
				subjectId={subjectId}
				topicId={primaryTopicId}
				initialCurriculumId={form.getValues('curriculumId')}
				initialGradeId={form.getValues('gradeId')}
				disabled={busy}
				subjectError={errors.subjectId?.message ?? messageFor('subjectId')}
				onSubjectChange={(subject) => {
					const options = { shouldDirty: true, shouldValidate: Boolean(subject) };
					if (form.getValues('subjectId') !== (subject?.id ?? 0)) {
						form.getValues('questions').forEach((question, i) => {
							if (question.topicId)
								form.setValue(`questions.${i}.topicId`, null, options);
						});
					}
					form.setValue('subjectId', subject?.id ?? 0, options);
					form.setValue('curriculumId', subject?.curriculumId ?? null, options);
					form.setValue('gradeId', subject?.gradeId ?? null, options);
					form.setValue('primaryTopicId', null, options);
					if (subject) {
						form.setValue(
							'educationStage',
							toEducationStageName(subject.educationStage),
							options,
						);
					}
				}}
				onTopicChange={(topicId) =>
					form.setValue('primaryTopicId', topicId, { shouldDirty: true })
				}
			/>

			<div className="grid grid-cols-1 gap-4">
				<FormField
					control={form.control}
					name="difficulty"
					label={QUIZ_STUDIO_MESSAGES.fields.difficulty}
				>
					{(field, fieldProps) => (
						<Select value={field.value} onValueChange={field.onChange} disabled={busy}>
							<SelectTrigger
								id={fieldProps.id}
								aria-invalid={fieldProps['aria-invalid']}
								aria-describedby={fieldProps['aria-describedby']}
							>
								<SelectValue />
							</SelectTrigger>
							<SelectContent>
								{DIFFICULTY_VALUES.map((difficulty) => (
									<SelectItem key={difficulty} value={difficulty}>
										{QUIZ_STUDIO_MESSAGES.difficultyLabels[difficulty]}
									</SelectItem>
								))}
							</SelectContent>
						</Select>
					)}
				</FormField>

				<FormField
					control={form.control}
					name="timeMinutes"
					validationMessage={messageFor('timeMinutes')}
					label={QUIZ_STUDIO_MESSAGES.fields.timeMinutes}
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
							min={0}
							disabled={busy}
						/>
					)}
				</FormField>

				<FormField
					control={form.control}
					name="passingScore"
					validationMessage={messageFor('passingScore')}
					label={QUIZ_STUDIO_MESSAGES.fields.passingScore}
				>
					{(field, fieldProps) => (
						<Input
							{...field}
							{...fieldProps}
							type="number"
							min={0}
							max={100}
							disabled={busy}
						/>
					)}
				</FormField>
			</div>

			<FormField
				control={form.control}
				name="description"
				validationMessage={messageFor('description')}
				label={QUIZ_STUDIO_MESSAGES.fields.description}
			>
				{(field, fieldProps) => (
					<Textarea
						{...field}
						{...fieldProps}
						rows={3}
						placeholder={QUIZ_STUDIO_MESSAGES.fields.descriptionPlaceholder}
						disabled={busy}
					/>
				)}
			</FormField>

			<div className="space-y-1.5">
				<Label htmlFor="studio-tags">{QUIZ_STUDIO_MESSAGES.fields.tags}</Label>
				<Controller
					control={form.control}
					name="tags"
					render={({ field }) => (
						<TagInput
							id="studio-tags"
							value={field.value}
							onChange={field.onChange}
							placeholder={QUIZ_STUDIO_MESSAGES.fields.tagsPlaceholder}
							ariaLabel={QUIZ_STUDIO_MESSAGES.fields.tags}
							disabled={busy}
						/>
					)}
				/>
			</div>
		</div>
	);
}
