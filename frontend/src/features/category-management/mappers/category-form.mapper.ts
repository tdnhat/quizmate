import type { CategoryFormValues } from '../configurations/category-form.schema';
import type { SaveCategoryRequest } from '../models/request/save-category.request';
import type { CategoryResponse } from '../models/response/category.response';

export function toCategoryFormDefaults(category?: CategoryResponse | null): CategoryFormValues {
	if (!category) {
		return {
			name: '',
			description: '',
			parentCategoryId: 'none',
			colorPreset: 'blue',
			icon: '',
			image: '',
			displayOrder: 0,
		};
	}

	return {
		name: category.name,
		description: category.description ?? '',
		parentCategoryId: category.parentCategoryId ? String(category.parentCategoryId) : 'none',
		colorPreset: category.colorPreset || 'blue',
		icon: category.icon ?? '',
		image: category.image ?? '',
		displayOrder: category.displayOrder ?? 0,
	};
}

export function toSaveCategoryRequest(values: CategoryFormValues): SaveCategoryRequest {
	return {
		name: values.name.trim(),
		description: values.description.trim() || null,
		parentCategoryId:
			values.parentCategoryId === 'none' ? null : Number(values.parentCategoryId),
		colorPreset: values.colorPreset || 'blue',
		icon: values.icon.trim() || null,
		image: values.image.trim() || null,
		displayOrder: Math.max(0, Number(values.displayOrder) || 0),
	};
}
