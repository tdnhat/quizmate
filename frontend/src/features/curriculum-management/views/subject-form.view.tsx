import { Check } from '@/shared/icons';
import { ColorSwatch } from '@/shared/ui/color-swatch';
import { ActionButton } from '@/shared/ui/button';
import { Controller, type Control } from 'react-hook-form';
import { cn } from '@/lib/cn';
import { FormField } from '@/shared/forms/form-field';
import { Input } from '@/shared/ui/input';
import { Label } from '@/shared/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/shared/ui/select';
import { Textarea } from '@/shared/ui/textarea';
import type { CurriculumResponse, GradeResponse } from '@/features/curriculum';
import { SUBJECT_FORM_MESSAGES } from '../configurations/messages.const';
import {
	SUBJECT_COLOR_PRESETS,
	type SubjectFormValues,
} from '../configurations/subject-form.schema';

export interface SubjectFormViewProps {
	control: Control<SubjectFormValues>;
	curriculums: CurriculumResponse[];
	grades: GradeResponse[];
	/** Clears the grade when the curriculum changes. */
	onCurriculumChange: (curriculumId: number) => void;
	isSubmitting?: boolean;
}

export function SubjectFormView({
	control,
	curriculums,
	grades,
	onCurriculumChange,
	isSubmitting = false,
}: SubjectFormViewProps) {
	return (
		<div className="space-y-4">
			<div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
				<FormField
					control={control}
					name="curriculumId"
					label={SUBJECT_FORM_MESSAGES.fields.curriculum}
					required
				>
					{(field, fieldProps) => (
						<Select
							value={field.value ? String(field.value) : undefined}
							onValueChange={(value) => {
								field.onChange(Number(value));
								onCurriculumChange(Number(value));
							}}
							disabled={isSubmitting}
						>
							<SelectTrigger
								ref={field.ref}
								id={fieldProps.id}
								aria-invalid={fieldProps['aria-invalid']}
								aria-describedby={fieldProps['aria-describedby']}
							>
								<SelectValue
									placeholder={SUBJECT_FORM_MESSAGES.fields.curriculumPlaceholder}
								/>
							</SelectTrigger>
							<SelectContent>
								{curriculums.map((curriculum) => (
									<SelectItem key={curriculum.id} value={String(curriculum.id)}>
										{curriculum.name}
									</SelectItem>
								))}
							</SelectContent>
						</Select>
					)}
				</FormField>

				<FormField
					control={control}
					name="gradeId"
					label={SUBJECT_FORM_MESSAGES.fields.grade}
					required
				>
					{(field, fieldProps) => (
						<Select
							value={field.value ? String(field.value) : undefined}
							onValueChange={(value) => field.onChange(Number(value))}
							disabled={isSubmitting || grades.length === 0}
						>
							<SelectTrigger
								ref={field.ref}
								id={fieldProps.id}
								aria-invalid={fieldProps['aria-invalid']}
								aria-describedby={fieldProps['aria-describedby']}
							>
								<SelectValue
									placeholder={SUBJECT_FORM_MESSAGES.fields.gradePlaceholder}
								/>
							</SelectTrigger>
							<SelectContent>
								{grades.map((grade) => (
									<SelectItem key={grade.id} value={String(grade.id)}>
										{grade.name}
									</SelectItem>
								))}
							</SelectContent>
						</Select>
					)}
				</FormField>
			</div>

			<FormField
				control={control}
				name="name"
				label={SUBJECT_FORM_MESSAGES.fields.name}
				required
			>
				{(field, fieldProps) => (
					<Input
						{...field}
						{...fieldProps}
						placeholder={SUBJECT_FORM_MESSAGES.fields.namePlaceholder}
						maxLength={120}
						disabled={isSubmitting}
					/>
				)}
			</FormField>

			<div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
				<FormField
					control={control}
					name="displayOrder"
					label={SUBJECT_FORM_MESSAGES.fields.displayOrder}
				>
					{(field, fieldProps) => (
						<Input
							{...field}
							{...fieldProps}
							type="number"
							min={0}
							disabled={isSubmitting}
						/>
					)}
				</FormField>
			</div>

			<div className="space-y-1.5">
				<Label id="subject-color-label">{SUBJECT_FORM_MESSAGES.fields.colorPreset}</Label>
				<Controller
					control={control}
					name="colorPreset"
					render={({ field }) => (
						<div role="group" aria-labelledby="subject-color-label" className="flex flex-wrap gap-2">
							{SUBJECT_COLOR_PRESETS.map((preset) => (
								<ActionButton
									key={preset}
									type="button"
									disabled={isSubmitting}
									onClick={() => field.onChange(preset)}
									aria-pressed={field.value === preset}
									className={cn(
										'inline-flex min-h-11 items-center gap-2 rounded-control border px-3 text-sm capitalize transition-colors motion-reduce:transition-none',
										field.value === preset
											? 'border-brand bg-brand-subtle font-semibold text-brand-on-subtle'
											: 'border-border-control text-text-secondary enabled:hover:bg-surface-muted',
									)}
								>
									<ColorSwatch preset={preset} />
									{preset}
									<Check aria-hidden="true" className={cn('size-4', field.value !== preset && 'invisible')} />
								</ActionButton>
							))}
						</div>
					)}
				/>
			</div>

			<div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
				<FormField control={control} name="icon" label={SUBJECT_FORM_MESSAGES.fields.icon}>
					{(field, fieldProps) => (
						<Input
							{...field}
							{...fieldProps}
							placeholder={SUBJECT_FORM_MESSAGES.fields.iconPlaceholder}
							maxLength={64}
							disabled={isSubmitting}
						/>
					)}
				</FormField>
			</div>

			<FormField
				control={control}
				name="description"
				label={SUBJECT_FORM_MESSAGES.fields.description}
			>
				{(field, fieldProps) => (
					<Textarea
						{...field}
						{...fieldProps}
						rows={3}
						maxLength={500}
						placeholder={SUBJECT_FORM_MESSAGES.fields.descriptionPlaceholder}
						disabled={isSubmitting}
					/>
				)}
			</FormField>
		</div>
	);
}
