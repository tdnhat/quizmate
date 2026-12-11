import type { PagingParams } from '@/shared/types/paging';

export interface CategoryListFilterRequest extends PagingParams {
	search?: string;
	parentCategoryId?: number;
	isActive?: boolean;
	isFeatured?: boolean;
}
