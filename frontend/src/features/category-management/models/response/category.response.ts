export interface CategoryResponse {
	id: number;
	name: string;
	slug: string;
	colorPreset: string;
	image: string;
	description: string;
	icon: string | null;
	parentCategoryId: number | null;
	parentCategoryName: string | null;
	displayOrder: number;
	quizCount: number;
	totalQuizCount: number;
	requiresQuizReassignment: boolean;
	isFeatured: boolean;
	isActive: boolean;
	createdAt: string;
}

export interface ToggleActiveCategoryResponse {
	id: number;
	isActive: boolean;
}
