import { useState } from 'react';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { SubjectPickerContainer } from '@/features/curriculum';
import { localize } from '@/lib/language';
import { isApiError } from '@/shared/api/api-error';
import { FormField } from '@/shared/forms/form-field';
import { applyApiFormErrors } from '@/shared/forms/use-api-form-errors';
import { notify } from '@/shared/notify';
import { Checkbox } from '@/shared/ui/checkbox';
import { FormDialog } from '@/shared/ui/form-dialog';
import { Input } from '@/shared/ui/input';
import { Label } from '@/shared/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/shared/ui/select';
import { QUIZ_STUDIO_MESSAGES } from '../configurations/messages.const';
import {
	type AiDraftFormValues,
	aiDraftSchema,
	DIFFICULTY_VALUES,
} from '../configurations/quiz-studio.schema';
import { useGenerateAiDraftMutation } from '../hooks/quiz-studio.queries';
import { toEducationStageName, toGenerateQuizRequest } from '../mappers/quiz-studio-form.mapper';
import type { GeneratedQuizDraftResponse } from '../models/response/quiz-draft.response';

const AI_FIELDS = ['title', 'subjectId', 'difficulty', 'numQuestions'] as const;

/** Fallback for responses from older servers. */
export interface AiDraftContext {
	curriculumId: number | null;
	gradeId: number | null;
}

export interface AiDraftDialogContainerProps {
	open: boolean;
	/** The studio's current subject, offered as the starting choice. */
	initialSubjectId: number | null;
	initialContext: AiDraftContext;
	initialStage: AiDraftFormValues['educationStage'];
	initialTopicId: number | null;
	onOpenChange: (open: boolean) => void;
	onGenerated: (draft: GeneratedQuizDraftResponse, context: AiDraftContext) => void;
}

export function AiDraftDialogContainer({
	open,
	initialSubjectId,
	initialContext,
	initialStage,
	initialTopicId,
	onOpenChange,
	onGenerated,
}: AiDraftDialogContainerProps) {
	const generateMutation = useGenerateAiDraftMutation();
	const [context, setContext] = useState<AiDraftContext>(initialContext);
	const [confirmedOverwrite, setConfirmedOverwrite] = useState(false);

	const form = useForm<AiDraftFormValues>({
		resolver: zodResolver(aiDraftSchema),
		defaultValues: {
			title: '',
			educationStage: initialStage,
			subjectId: initialSubjectId ?? 0,
			topicId: initialTopicId,
			difficulty: 'Beginner',
			numQuestions: 5,
			includeExplanations: true,
		},
		mode: 'onTouched',
	});
	const subjectId = useWatch({ control: form.control, name: 'subjectId' });
	const topicId = useWatch({ control: form.control, name: 'topicId' });

	const handleSubmit = form.handleSubmit(async (values) => {
		if (!confirmedOverwrite) return;
		try {
			const generated = await generateMutation.mutateAsync(
				toGenerateQuizRequest(values, context),
			);
			onGenerated(generated, context);
			if (generated.missingQuestionCount) {
				notify.info(QUIZ_STUDIO_MESSAGES.aiDialog.partial(generated.missingQuestionCount));
			}
			setConfirmedOverwrite(false);
			onOpenChange(false);
		} catch (error) {
			if (isApiError(error)) {
				if (error.status === 504 || error.status === 502) {
					notify.error(
						error.status === 504
							? QUIZ_STUDIO_MESSAGES.aiDialog.timeout
							: QUIZ_STUDIO_MESSAGES.aiDialog.failed,
					);
					return;
				}
				if (error.status === 429) {
					notify.error(QUIZ_STUDIO_MESSAGES.aiDialog.rateLimited(error.retryAfter));
					return;
				}
				const mapped = applyApiFormErrors(error, {
					setError: form.setError,
					setFocus: form.setFocus,
					knownFields: AI_FIELDS,
				});
				if (mapped) return;
			}
			notify.error(error);
		}
	});

	return (
		<FormDialog
			open={open}
			onOpenChange={(nextOpen) => {
				if (!nextOpen) setConfirmedOverwrite(false);
				onOpenChange(nextOpen);
			}}
			title={QUIZ_STUDIO_MESSAGES.aiDialog.title}
			description={QUIZ_STUDIO_MESSAGES.aiDialog.description}
			submitText={QUIZ_STUDIO_MESSAGES.aiDialog.submitText}
			submitDisabled={!confirmedOverwrite}
			isSubmitting={generateMutation.isPending}
			isDirty={form.formState.isDirty}
			onSubmit={handleSubmit}
		>
			<FormField
				control={form.control}
				name="title"
				label={QUIZ_STUDIO_MESSAGES.aiDialog.topicLabel}
				required
			>
				{(field, fieldProps) => (
					<Input
						{...field}
						{...fieldProps}
						placeholder={QUIZ_STUDIO_MESSAGES.aiDialog.topicPlaceholder}
						disabled={generateMutation.isPending}
					/>
				)}
			</FormField>

			<SubjectPickerContainer
				idPrefix="ai-draft"
				initialCurriculumId={initialContext.curriculumId}
				initialGradeId={initialContext.gradeId}
				subjectId={subjectId}
				topicId={topicId}
				disabled={generateMutation.isPending}
				subjectError={form.formState.errors.subjectId?.message}
				onSubjectChange={(subject) => {
					const options = { shouldDirty: true, shouldValidate: Boolean(subject) };
					form.setValue('subjectId', subject?.id ?? 0, options);
					form.setValue('topicId', null, options);
					if (subject) {
						form.setValue(
							'educationStage',
							toEducationStageName(subject.educationStage),
						);
					}
					setContext({
						curriculumId: subject?.curriculumId ?? null,
						gradeId: subject?.gradeId ?? null,
					});
				}}
				onTopicChange={(next) => form.setValue('topicId', next, { shouldDirty: true })}
			/>

			<div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
				<FormField
					control={form.control}
					name="difficulty"
					label={QUIZ_STUDIO_MESSAGES.aiDialog.difficultyLabel}
				>
					{(field, fieldProps) => (
						<Select
							value={field.value}
							onValueChange={field.onChange}
							disabled={generateMutation.isPending}
						>
							<SelectTrigger id={fieldProps.id}>
								<SelectValue />
							</SelectTrigger>
							<SelectContent className="studio-workbench-overlay">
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
					name="numQuestions"
					label={QUIZ_STUDIO_MESSAGES.aiDialog.numQuestionsLabel}
				>
					{(field, fieldProps) => (
						<Input
							{...field}
							{...fieldProps}
							type="number"
							min={1}
							max={20}
							className="font-mono tabular-nums"
							disabled={generateMutation.isPending}
						/>
					)}
				</FormField>
			</div>

			<Controller
				control={form.control}
				name="includeExplanations"
				render={({ field }) => (
					<div className="flex items-center gap-2">
						<Checkbox
							id="ai-include-explanations"
							checked={field.value}
							onCheckedChange={(checked) => field.onChange(Boolean(checked))}
							disabled={generateMutation.isPending}
						/>
						<Label htmlFor="ai-include-explanations">
							{QUIZ_STUDIO_MESSAGES.aiDialog.includeExplanationsLabel}
						</Label>
					</div>
				)}
			/>

			<div
				role="note"
				className="space-y-2 border-s-4 border-warning bg-warning-subtle p-3 text-sm text-text-primary"
			>
				<p>
					{localize(
						'Generating an AI draft will replace the current title, settings, and questions in this editor.',
						'Tạo bản nháp bằng AI sẽ thay thế tiêu đề, cài đặt và toàn bộ câu hỏi đang mở trong trình soạn thảo.',
					)}
				</p>
				<div className="flex items-center gap-2">
					<Checkbox
						id="ai-confirm-overwrite"
						checked={confirmedOverwrite}
						onCheckedChange={(checked) => setConfirmedOverwrite(Boolean(checked))}
						disabled={generateMutation.isPending}
					/>
					<Label htmlFor="ai-confirm-overwrite" className="cursor-pointer">
						{localize(
							'I understand and want to replace the current draft.',
							'Tôi hiểu và đồng ý thay thế bản nháp hiện tại.',
						)}
					</Label>
				</div>
			</div>
		</FormDialog>
	);
}
