export interface SaveCategoryRequest {
	name: string;
	description?: string | null;
	image?: string | null;
	colorPreset?: string | null;
	parentCategoryId?: number | null;
	icon?: string | null;
	displayOrder: number;
}

export interface CategoryOrderItem {
	categoryId: number;
	displayOrder: number;
}

export interface ReorderCategoriesRequest {
	items: CategoryOrderItem[];
}
