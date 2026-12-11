import type { CategoryListFilterRequest } from '../models/request/category-list-filter.request';

export const categoryManagementKeys = {
	all: ['category-management'] as const,
	lists: () => [...categoryManagementKeys.all, 'list'] as const,
	list: (filter: CategoryListFilterRequest) =>
		[...categoryManagementKeys.lists(), filter] as const,
	active: () => [...categoryManagementKeys.all, 'active'] as const,
};
