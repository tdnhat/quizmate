import { StudioSelect } from '../views/studio-select.view';
import { ExamControls } from '../views/exam-controls.view';
import { studioFieldStyles } from '../configurations/studio-field-styles';
import { localize } from '@/lib/language';
import { Controller, type UseFormReturn, useFormState, useWatch } from 'react-hook-form';
import { publishErrorLabel } from '../configurations/publish-error-label';
import { type ServerPublishCheck, usePublishChecklist } from '../hooks/use-publish-checklist';
import { SubjectPickerContainer } from '@/features/curriculum';
import type { QuizResponse } from '@/features/quizzes';
import { FormField } from '@/shared/forms/form-field';
import { StudioTags } from '../views/studio-tags.view';
import { QUIZ_STUDIO_MESSAGES } from '../configurations/messages.const';
import {
	examDefaults,
	DIFFICULTY_VALUES,
	type QuizStudioFormValues,
} from '../configurations/quiz-studio.schema';
import { toEducationStageName } from '../mappers/quiz-studio-form.mapper';

export interface StudioSettingsPanelContainerProps {
	validationPath?: string;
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
	validationPath,
	serverCheck,
}: StudioSettingsPanelContainerProps) {
	const exam = useWatch({ control: form.control, name: 'examSettings' });
	const checklist = usePublishChecklist(
		form,
		serverCheck,
		!!validationPath && validationPath !== 'gradeId',
	);
	const messageFor = (field: string) => {
		const issue =
			validationPath === field &&
			checklist.find((error) => error.questionIndex === null && error.field === field);
		return issue ? publishErrorLabel(issue.message) : undefined;
	};
	const [subjectId, primaryTopicId] = useWatch({
		control: form.control,
		name: ['subjectId', 'primaryTopicId'],
	});
	const { errors } = useFormState({ control: form.control, name: 'subjectId' });
	return (
		<div className={'@container min-w-0 space-y-5 ' + studioFieldStyles}>
			<ExamControls form={form} disabled={busy} />
			<section tabIndex={-1} id="studio-settings-grading" className="space-y-2.5">
				<h3>{localize('Grading & difficulty', 'Quy tắc chấm điểm & Độ khó')}</h3>
				<div className="studio-timing rounded-lg border p-4">
					<FormField
						control={form.control}
						name="passingScore"
						validationMessage={messageFor('passingScore')}
						label={QUIZ_STUDIO_MESSAGES.fields.passingScore}
					>
						{(field, fieldProps) => (
							<input
								{...field}
								{...fieldProps}
								type="number"
								min={0}
								max={100}
								className="tabular-nums"
								disabled={busy}
							/>
						)}
					</FormField>
					<FormField
						control={form.control}
						name="difficulty"
						label={QUIZ_STUDIO_MESSAGES.fields.difficulty}
					>
						{(field, fieldProps) => (
							<StudioSelect
								{...fieldProps}
								ref={field.ref}
								value={field.value}
								onBlur={field.onBlur}
								onValueChange={field.onChange}
								disabled={busy}
								options={DIFFICULTY_VALUES.map((value) => ({
									value,
									label: QUIZ_STUDIO_MESSAGES.difficultyLabels[value],
								}))}
							/>
						)}
					</FormField>
					{(['estimatedDifficulty', 'expectedCompletion'] as const).map((key) => {
						const difficulty = key === 'estimatedDifficulty';
						const max = difficulty ? 10 : 100;
						const value = exam?.[key];
						const invalid =
							value != null &&
							(value < 0 || value > max || (!difficulty && !Number.isInteger(value)));
						return (
							<label key={key}>
								{difficulty
									? localize(
											'Estimated difficulty (/10)',
											'Ước tính độ khó (/10)',
										)
									: localize(
											'Expected completion (%)',
											'Tỷ lệ hoàn thành dự kiến (%)',
										)}
								<input
									type="number"
									min={0}
									max={max}
									step={difficulty ? 'any' : 1}
									disabled={busy}
									value={value ?? ''}
									aria-invalid={invalid}
									onChange={(e) =>
										form.setValue(
											'examSettings',
											{
												...(exam ?? examDefaults),
												[key]:
													e.target.value === ''
														? null
														: Number(e.target.value),
											},
											{ shouldDirty: true, shouldValidate: true },
										)
									}
								/>
								{invalid && (
									<span role="alert">
										{difficulty
											? localize('Use 0–10', 'Nhập từ 0 đến 10')
											: localize(
													'Use an integer from 0 to 100',
													'Nhập số nguyên từ 0 đến 100',
												)}
									</span>
								)}
							</label>
						);
					})}
				</div>
			</section>

			<section tabIndex={-1} id="studio-settings-subject" className="space-y-2.5">
				<h3 className="text-base font-semibold text-[var(--studio-ink)]">
					{localize('Grade & subject', 'Khối lớp & Môn học')}
				</h3>
				<div className="space-y-4 rounded-[var(--studio-radius-lg)] border border-[var(--studio-border)] bg-[var(--studio-surface)] p-4">
					<p className="text-xs text-[var(--studio-ink-muted)]">
						{localize(
							'Choose a grade to find the required subject. The optional primary topic applies to questions without a topic in learning reports.',
							'Chọn khối để tìm môn học bắt buộc. Trong báo cáo, câu chưa gắn chủ đề sẽ dùng chủ đề chính của đề nếu có.',
						)}
					</p>
					<SubjectPickerContainer
						menuClassName="studio-workbench-overlay studio-dropdown-menu"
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
				</div>
			</section>

			<section tabIndex={-1} id="studio-settings-meta" className="space-y-2.5">
				<h3 className="text-base font-semibold text-[var(--studio-ink)]">
					{localize('Description & Tags', 'Mô tả & Thẻ')}
				</h3>
				<div className="space-y-4 rounded-[var(--studio-radius-lg)] border border-[var(--studio-border)] bg-[var(--studio-surface)] p-4">
					<FormField
						control={form.control}
						name="description"
						validationMessage={messageFor('description')}
						label={QUIZ_STUDIO_MESSAGES.fields.description}
					>
						{(field, fieldProps) => (
							<textarea
								className="studio-prompt"
								{...field}
								{...fieldProps}
								rows={3}
								placeholder={QUIZ_STUDIO_MESSAGES.fields.descriptionPlaceholder}
								disabled={busy}
							/>
						)}
					</FormField>

					<div className="space-y-1.5">
						<label htmlFor="studio-tags">{QUIZ_STUDIO_MESSAGES.fields.tags}</label>
						<Controller
							control={form.control}
							name="tags"
							render={({ field }) => (
								<StudioTags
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
			</section>
		</div>
	);
}
