import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { isApiError } from '@/shared/api/api-error';
import { applyApiFormErrors } from '@/shared/forms/use-api-form-errors';
import { notify } from '@/shared/notify';
import { FormDialog } from '@/shared/ui/form-dialog';
import {
	categoryFormSchema,
	type CategoryFormValues,
} from '../configurations/category-form.schema';
import { CATEGORY_FORM_MESSAGES } from '../configurations/messages.const';
import { useSaveCategory } from '../hooks/category-management.queries';
import { toCategoryFormDefaults, toSaveCategoryRequest } from '../mappers/category-form.mapper';
import type { CategoryResponse } from '../models/response/category.response';
import { CategoryFormView } from '../views/category-form.view';

const FORM_FIELDS = [
	'name',
	'description',
	'parentCategoryId',
	'colorPreset',
	'icon',
	'image',
	'displayOrder',
] as const;

export interface CategoryFormContainerProps {
	open: boolean;
	editingCategory: CategoryResponse | null;
	rootCategories: CategoryResponse[];
	onOpenChange: (open: boolean) => void;
}

export function CategoryFormContainer({
	open,
	editingCategory,
	rootCategories,
	onOpenChange,
}: CategoryFormContainerProps) {
	const saveMutation = useSaveCategory();

	const form = useForm<CategoryFormValues>({
		resolver: zodResolver(categoryFormSchema),
		defaultValues: toCategoryFormDefaults(editingCategory),
		mode: 'onTouched',
	});

	const availableParents = rootCategories.filter(
		(cat) => !editingCategory || cat.id !== editingCategory.id,
	);

	const handleSubmit = form.handleSubmit(async (values) => {
		try {
			await saveMutation.mutateAsync({
				id: editingCategory?.id,
				request: toSaveCategoryRequest(values),
			});
			onOpenChange(false);
		} catch (error) {
			if (isApiError(error)) {
				if (error.status === 409) {
					form.setError('name', {
						type: 'server',
						message: error.message || CATEGORY_FORM_MESSAGES.duplicateNameError,
					});
					return;
				}
				const mapped = applyApiFormErrors(error, {
					setError: form.setError,
					knownFields: FORM_FIELDS,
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
			title={
				editingCategory
					? CATEGORY_FORM_MESSAGES.editTitle
					: CATEGORY_FORM_MESSAGES.createTitle
			}
			description={CATEGORY_FORM_MESSAGES.description}
			submitText={
				editingCategory
					? CATEGORY_FORM_MESSAGES.editSubmit
					: CATEGORY_FORM_MESSAGES.createSubmit
			}
			isSubmitting={saveMutation.isPending}
			isDirty={form.formState.isDirty}
			onSubmit={handleSubmit}
		>
			<CategoryFormView
				control={form.control}
				availableParents={availableParents}
				isSubmitting={saveMutation.isPending}
			/>
		</FormDialog>
	);
}
