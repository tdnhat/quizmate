import {
	keepPreviousData,
	useMutation,
	useQuery,
	useQueryClient,
} from '@tanstack/react-query';
import { notify } from '@/shared/notify';
import type { PagingResult } from '@/shared/types/paging';
import { categoryManagementApi } from '../api/category-management.api';
import { CATEGORY_TOAST_MESSAGES } from '../configurations/messages.const';
import type { CategoryListFilterRequest } from '../models/request/category-list-filter.request';
import type {
	CategoryOrderItem,
	SaveCategoryRequest,
} from '../models/request/save-category.request';
import type { CategoryResponse } from '../models/response/category.response';
import { categoryManagementKeys } from './category-management.keys';

export function useCategoryManagementList(filter: CategoryListFilterRequest) {
	return useQuery({
		queryKey: categoryManagementKeys.list(filter),
		queryFn: () => categoryManagementApi.listManagement(filter),
		placeholderData: keepPreviousData,
	});
}

export function useActiveCategories() {
	return useQuery({
		queryKey: categoryManagementKeys.active(),
		queryFn: () => categoryManagementApi.listActive(),
	});
}

export function useSaveCategory() {
	const queryClient = useQueryClient();

	return useMutation({
		mutationFn: async ({ id, request }: { id?: number; request: SaveCategoryRequest }) =>
			id
				? categoryManagementApi.update(id, request)
				: categoryManagementApi.create(request),
		onSuccess: (_data, variables) => {
			notify.success(
				variables.id
					? CATEGORY_TOAST_MESSAGES.updated(variables.request.name)
					: CATEGORY_TOAST_MESSAGES.created(variables.request.name),
			);
			void queryClient.invalidateQueries({ queryKey: categoryManagementKeys.all });
		},
	});
}

export function useToggleCategoryFeatured() {
	const queryClient = useQueryClient();

	return useMutation({
		mutationFn: ({ category }: { category: CategoryResponse }) =>
			categoryManagementApi.toggleFeatured(category.id),
		onMutate: async ({ category }) => {
			await queryClient.cancelQueries({ queryKey: categoryManagementKeys.lists() });
			const snapshots = queryClient.getQueriesData<PagingResult<CategoryResponse>>({
				queryKey: categoryManagementKeys.lists(),
			});

			queryClient.setQueriesData<PagingResult<CategoryResponse>>(
				{ queryKey: categoryManagementKeys.lists() },
				(old) =>
					old
						? {
								...old,
								items: old.items.map((item) =>
									item.id === category.id
										? { ...item, isFeatured: !item.isFeatured }
										: item,
								),
							}
						: old,
			);

			return { snapshots };
		},
		onError: (error, _vars, context) => {
			context?.snapshots.forEach(([key, data]) => {
				queryClient.setQueryData(key, data);
			});
			notify.error(error);
		},
		onSuccess: (_data, { category }) => {
			notify.success(CATEGORY_TOAST_MESSAGES.featuredUpdated(category.name));
		},
		onSettled: () => {
			void queryClient.invalidateQueries({ queryKey: categoryManagementKeys.all });
		},
	});
}

export function useToggleCategoryActive() {
	const queryClient = useQueryClient();

	return useMutation({
		mutationFn: ({ category }: { category: CategoryResponse }) =>
			categoryManagementApi.toggleActive(category.id),
		onMutate: async ({ category }) => {
			await queryClient.cancelQueries({ queryKey: categoryManagementKeys.lists() });
			const snapshots = queryClient.getQueriesData<PagingResult<CategoryResponse>>({
				queryKey: categoryManagementKeys.lists(),
			});

			queryClient.setQueriesData<PagingResult<CategoryResponse>>(
				{ queryKey: categoryManagementKeys.lists() },
				(old) =>
					old
						? {
								...old,
								items: old.items.map((item) =>
									item.id === category.id
										? { ...item, isActive: !item.isActive }
										: item,
								),
							}
						: old,
			);

			return { snapshots };
		},
		onError: (error, _vars, context) => {
			context?.snapshots.forEach(([key, data]) => {
				queryClient.setQueryData(key, data);
			});
			notify.error(error);
		},
		onSuccess: (result, { category }) => {
			notify.success(
				result.isActive
					? CATEGORY_TOAST_MESSAGES.activated(category.name)
					: CATEGORY_TOAST_MESSAGES.deactivated(category.name),
			);
		},
		onSettled: () => {
			void queryClient.invalidateQueries({ queryKey: categoryManagementKeys.all });
		},
	});
}

export function useReorderCategories() {
	const queryClient = useQueryClient();

	return useMutation({
		mutationFn: (items: CategoryOrderItem[]) => categoryManagementApi.reorder(items),
		onSuccess: () => {
			void queryClient.invalidateQueries({ queryKey: categoryManagementKeys.all });
		},
	});
}

export function useDeleteCategory() {
	const queryClient = useQueryClient();

	return useMutation({
		mutationFn: ({
			category,
			reassignToCategoryId,
		}: {
			category: CategoryResponse;
			reassignToCategoryId?: number;
		}) => categoryManagementApi.remove(category.id, reassignToCategoryId),
		onSuccess: (_data, { category }) => {
			notify.success(CATEGORY_TOAST_MESSAGES.deleted(category.name));
			void queryClient.invalidateQueries({ queryKey: categoryManagementKeys.all });
		},
	});
}
