import type { Control } from 'react-hook-form';
import type { TopicResponse } from '@/features/curriculum';
import { FormField } from '@/shared/forms/form-field';
import { Input } from '@/shared/ui/input';
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from '@/shared/ui/select';
import { Textarea } from '@/shared/ui/textarea';
import { TOPIC_MESSAGES } from '../configurations/messages.const';
import type { TopicFormValues } from '../configurations/subject-form.schema';

export interface TopicFormViewProps {
	control: Control<TopicFormValues>;
	parentOptions: TopicResponse[];
	isSubmitting?: boolean;
}

export function TopicFormView({ control, parentOptions, isSubmitting = false }: TopicFormViewProps) {
	return (
		<div className="space-y-4">
			<FormField control={control} name="name" label={TOPIC_MESSAGES.fields.name} required>
				{(field, fieldProps) => (
					<Input
						{...field}
						{...fieldProps}
						placeholder={TOPIC_MESSAGES.fields.namePlaceholder}
						maxLength={150}
						disabled={isSubmitting}
					/>
				)}
			</FormField>

			<div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
				<FormField control={control} name="parentTopicId" label={TOPIC_MESSAGES.fields.parent}>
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
								<SelectValue />
							</SelectTrigger>
							<SelectContent>
								<SelectItem value="none">{TOPIC_MESSAGES.fields.parentNone}</SelectItem>
								{parentOptions.map((topic) => (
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
					name="displayOrder"
					label={TOPIC_MESSAGES.fields.displayOrder}
				>
					{(field, fieldProps) => (
						<Input {...field} {...fieldProps} type="number" min={0} disabled={isSubmitting} />
					)}
				</FormField>
			</div>

			<FormField control={control} name="description" label={TOPIC_MESSAGES.fields.description}>
				{(field, fieldProps) => (
					<Textarea
						{...field}
						{...fieldProps}
						rows={3}
						maxLength={500}
						placeholder={TOPIC_MESSAGES.fields.descriptionPlaceholder}
						disabled={isSubmitting}
					/>
				)}
			</FormField>
		</div>
	);
}
