import { Controller, type Control } from 'react-hook-form';
import { cn } from '@/lib/cn';
import { FormField } from '@/shared/forms/form-field';
import { Input } from '@/shared/ui/input';
import { Label } from '@/shared/ui/label';
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from '@/shared/ui/select';
import { Textarea } from '@/shared/ui/textarea';
import {
	CATEGORY_COLOR_PRESETS,
	type CategoryFormValues,
} from '../configurations/category-form.schema';
import { CATEGORY_FORM_MESSAGES } from '../configurations/messages.const';
import type { CategoryResponse } from '../models/response/category.response';

export interface CategoryFormViewProps {
	control: Control<CategoryFormValues>;
	availableParents: CategoryResponse[];
	isSubmitting?: boolean;
}

export function CategoryFormView({
	control,
	availableParents,
	isSubmitting = false,
}: CategoryFormViewProps) {
	return (
		<div className="space-y-4">
			<FormField
				control={control}
				name="name"
				label={CATEGORY_FORM_MESSAGES.fields.name}
				required
			>
				{(field, fieldProps) => (
					<Input
						{...field}
						{...fieldProps}
						placeholder={CATEGORY_FORM_MESSAGES.fields.namePlaceholder}
						maxLength={100}
						disabled={isSubmitting}
					/>
				)}
			</FormField>

			<div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
				<FormField
					control={control}
					name="parentCategoryId"
					label={CATEGORY_FORM_MESSAGES.fields.parent}
				>
					{(field, fieldProps) => (
						<Select
							value={field.value}
							onValueChange={field.onChange}
							disabled={isSubmitting}
						>
							<SelectTrigger
								id={fieldProps.id}
								aria-invalid={fieldProps['aria-invalid']}
								aria-describedby={fieldProps['aria-describedby']}
							>
								<SelectValue
									placeholder={CATEGORY_FORM_MESSAGES.fields.parentPlaceholder}
								/>
							</SelectTrigger>
							<SelectContent>
								<SelectItem value="none">
									{CATEGORY_FORM_MESSAGES.fields.parentNone}
								</SelectItem>
								{availableParents.map((cat) => (
									<SelectItem key={cat.id} value={String(cat.id)}>
										{cat.name}
									</SelectItem>
								))}
							</SelectContent>
						</Select>
					)}
				</FormField>

				<FormField
					control={control}
					name="displayOrder"
					label={CATEGORY_FORM_MESSAGES.fields.displayOrder}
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
				<Label>{CATEGORY_FORM_MESSAGES.fields.colorPreset}</Label>
				<Controller
					control={control}
					name="colorPreset"
					render={({ field }) => (
						<div className="flex flex-wrap gap-2">
							{CATEGORY_COLOR_PRESETS.map((preset) => (
								<button
									key={preset}
									type="button"
									disabled={isSubmitting}
									onClick={() => field.onChange(preset)}
									aria-pressed={field.value === preset}
									className={cn(
										'cursor-pointer rounded-full border px-2.5 py-1 text-xs capitalize transition',
										field.value === preset
											? 'border-brand bg-brand-subtle font-semibold text-brand-hover'
											: 'border-border-default text-text-secondary hover:border-text-muted',
									)}
								>
									{preset}
								</button>
							))}
						</div>
					)}
				/>
			</div>

			<div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
				<FormField
					control={control}
					name="icon"
					label={CATEGORY_FORM_MESSAGES.fields.icon}
				>
					{(field, fieldProps) => (
						<Input
							{...field}
							{...fieldProps}
							placeholder={CATEGORY_FORM_MESSAGES.fields.iconPlaceholder}
							maxLength={100}
							disabled={isSubmitting}
						/>
					)}
				</FormField>

				<FormField
					control={control}
					name="image"
					label={CATEGORY_FORM_MESSAGES.fields.image}
				>
					{(field, fieldProps) => (
						<Input
							{...field}
							{...fieldProps}
							placeholder={CATEGORY_FORM_MESSAGES.fields.imagePlaceholder}
							disabled={isSubmitting}
						/>
					)}
				</FormField>
			</div>

			<FormField
				control={control}
				name="description"
				label={CATEGORY_FORM_MESSAGES.fields.description}
			>
				{(field, fieldProps) => (
					<Textarea
						{...field}
						{...fieldProps}
						rows={3}
						maxLength={1000}
						placeholder={CATEGORY_FORM_MESSAGES.fields.descriptionPlaceholder}
						disabled={isSubmitting}
					/>
				)}
			</FormField>
		</div>
	);
}
