import { CATEGORY_ENDPOINTS } from '@/config/api-endpoints';
import { buildQueryString } from '@/lib/query-string';
import { httpClient } from '@/shared/api/http-client';
import { normalizePagingParams } from '@/shared/api/paging';
import type { PagingResult } from '@/shared/types/paging';
import type { CategoryListFilterRequest } from '../models/request/category-list-filter.request';
import type {
	CategoryOrderItem,
	SaveCategoryRequest,
} from '../models/request/save-category.request';
import type {
	CategoryResponse,
	ToggleActiveCategoryResponse,
} from '../models/response/category.response';

export const categoryManagementApi = {
	async listManagement(
		filter: CategoryListFilterRequest = {},
	): Promise<PagingResult<CategoryResponse>> {
		const paging = normalizePagingParams({
			page: filter.page,
			pageSize: filter.pageSize ?? 15,
		});
		const qs = buildQueryString({
			search: filter.search?.trim(),
			parentCategoryId: filter.parentCategoryId,
			isActive: filter.isActive,
			isFeatured: filter.isFeatured,
			page: paging.page,
			pageSize: paging.pageSize,
		});
		const response = await httpClient.get<PagingResult<CategoryResponse>>(
			`${CATEGORY_ENDPOINTS.management}${qs}`,
		);
		return response.data;
	},

	async listActive(): Promise<CategoryResponse[]> {
		const response = await httpClient.get<CategoryResponse[]>(CATEGORY_ENDPOINTS.list);
		return response.data;
	},

	async create(request: SaveCategoryRequest): Promise<number> {
		const response = await httpClient.post<number>(CATEGORY_ENDPOINTS.list, request);
		return response.data;
	},

	async update(id: number, request: SaveCategoryRequest): Promise<number> {
		const response = await httpClient.put<number>(CATEGORY_ENDPOINTS.byId(id), request);
		return response.data;
	},

	async toggleFeatured(id: number): Promise<number> {
		const response = await httpClient.post<number>(CATEGORY_ENDPOINTS.toggleFeatured(id));
		return response.data;
	},

	async toggleActive(id: number): Promise<ToggleActiveCategoryResponse> {
		const response = await httpClient.post<ToggleActiveCategoryResponse>(
			CATEGORY_ENDPOINTS.toggleActive(id),
		);
		return response.data;
	},

	async reorder(items: CategoryOrderItem[]): Promise<void> {
		await httpClient.patch(CATEGORY_ENDPOINTS.displayOrder, { items });
	},

	async remove(id: number, reassignToCategoryId?: number): Promise<void> {
		const qs = buildQueryString({ reassignToCategoryId });
		await httpClient.delete(`${CATEGORY_ENDPOINTS.byId(id)}${qs}`);
	},
};
