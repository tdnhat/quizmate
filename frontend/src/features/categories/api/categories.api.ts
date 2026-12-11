import { CATEGORY_ENDPOINTS } from '@/config/api-endpoints';
import { httpClient } from '@/shared/api/http-client';
import type { CategoryResponse } from '../models/response/category.response';

export const categoriesApi = {
	async listAll(): Promise<CategoryResponse[]> {
		const response = await httpClient.get<CategoryResponse[]>(CATEGORY_ENDPOINTS.list, {
			authMode: 'none',
		});
		return response.data;
	},

	async getBySlug(slug: string): Promise<CategoryResponse> {
		const response = await httpClient.get<CategoryResponse>(
			CATEGORY_ENDPOINTS.bySlug(slug),
			{ authMode: 'none' },
		);
		return response.data;
	},

	async listFeatured(): Promise<CategoryResponse[]> {
		const response = await httpClient.get<CategoryResponse[]>(CATEGORY_ENDPOINTS.featured, {
			authMode: 'none',
		});
		return response.data;
	},

	async listPopular(): Promise<CategoryResponse[]> {
		const response = await httpClient.get<CategoryResponse[]>(CATEGORY_ENDPOINTS.popular, {
			authMode: 'none',
		});
		return response.data;
	},

	async listRecentlyAdded(): Promise<CategoryResponse[]> {
		const response = await httpClient.get<CategoryResponse[]>(
			CATEGORY_ENDPOINTS.recentlyAdded,
			{ authMode: 'none' },
		);
		return response.data;
	},
};
