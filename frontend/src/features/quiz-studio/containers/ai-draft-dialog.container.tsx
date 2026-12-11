import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import type { CategoryResponse } from '@/features/categories';
import { isApiError } from '@/shared/api/api-error';
import { FormField } from '@/shared/forms/form-field';
import { applyApiFormErrors } from '@/shared/forms/use-api-form-errors';
import { notify } from '@/shared/notify';
import { Checkbox } from '@/shared/ui/checkbox';
import { FormDialog } from '@/shared/ui/form-dialog';
import { Input } from '@/shared/ui/input';
import { Label } from '@/shared/ui/label';
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from '@/shared/ui/select';
import { QUIZ_STUDIO_MESSAGES } from '../configurations/messages.const';
import { type AiDraftFormValues, aiDraftSchema } from '../configurations/quiz-studio.schema';
import { useGenerateAiDraftMutation } from '../hooks/quiz-studio.queries';
import type { GeneratedQuizDraftResponse } from '../models/response/quiz-draft.response';

const AI_FIELDS = ['title', 'categoryId', 'difficulty', 'numQuestions'] as const;

export interface AiDraftDialogContainerProps {
	open: boolean;
	categories: CategoryResponse[];
	onOpenChange: (open: boolean) => void;
	onGenerated: (draft: GeneratedQuizDraftResponse) => void;
}

export function AiDraftDialogContainer({
	open,
	categories,
	onOpenChange,
	onGenerated,
}: AiDraftDialogContainerProps) {
	const generateMutation = useGenerateAiDraftMutation();

	const form = useForm<AiDraftFormValues>({
		resolver: zodResolver(aiDraftSchema),
		defaultValues: {
			title: '',
			categoryId: categories[0]?.id ?? 0,
			difficulty: 'Beginner',
			numQuestions: 5,
			includeExplanations: true,
		},
		mode: 'onTouched',
	});

	const handleSubmit = form.handleSubmit(async (values) => {
		try {
			const generated = await generateMutation.mutateAsync(values);
			onGenerated(generated);
			onOpenChange(false);
		} catch (error) {
			if (isApiError(error)) {
				if (error.status === 429) {
					notify.error(QUIZ_STUDIO_MESSAGES.aiDialog.rateLimited(error.retryAfter));
					return;
				}
				const mapped = applyApiFormErrors(error, {
					setError: form.setError,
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
			onOpenChange={onOpenChange}
			title={QUIZ_STUDIO_MESSAGES.aiDialog.title}
			description={QUIZ_STUDIO_MESSAGES.aiDialog.description}
			submitText={QUIZ_STUDIO_MESSAGES.aiDialog.submitText}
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

			<div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
				<FormField
					control={form.control}
					name="categoryId"
					label={QUIZ_STUDIO_MESSAGES.aiDialog.categoryLabel}
					required
				>
					{(field, fieldProps) => (
						<Select
							value={field.value ? String(field.value) : ''}
							onValueChange={(value) => field.onChange(Number(value))}
							disabled={generateMutation.isPending}
						>
							<SelectTrigger
								id={fieldProps.id}
								aria-invalid={fieldProps['aria-invalid']}
							>
								<SelectValue
									placeholder={QUIZ_STUDIO_MESSAGES.fields.categoryPlaceholder}
								/>
							</SelectTrigger>
							<SelectContent>
								{categories.map((cat) => (
									<SelectItem key={cat.id} value={String(cat.id)}>
										{cat.name}
									</SelectItem>
								))}
							</SelectContent>
						</Select>
					)}
				</FormField>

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
							<SelectContent>
								<SelectItem value="Beginner">Beginner</SelectItem>
								<SelectItem value="Intermediate">Intermediate</SelectItem>
								<SelectItem value="Advanced">Advanced</SelectItem>
							</SelectContent>
						</Select>
					)}
				</FormField>
			</div>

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
						max={30}
						disabled={generateMutation.isPending}
					/>
				)}
			</FormField>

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
		</FormDialog>
	);
}
