import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { type ListQuizzesRequest, quizzesApi } from '@/features/quizzes';
import { categoriesApi } from '../api/categories.api';
import { categoriesKeys } from './categories.keys';

export function useAllCategories() {
	return useQuery({
		queryKey: categoriesKeys.list(),
		queryFn: () => categoriesApi.listAll(),
	});
}

export function useFeaturedCategories() {
	return useQuery({
		queryKey: categoriesKeys.featured(),
		queryFn: () => categoriesApi.listFeatured(),
	});
}

export function usePopularCategories() {
	return useQuery({
		queryKey: categoriesKeys.popular(),
		queryFn: () => categoriesApi.listPopular(),
	});
}

export function useRecentlyAddedCategories() {
	return useQuery({
		queryKey: categoriesKeys.recentlyAdded(),
		queryFn: () => categoriesApi.listRecentlyAdded(),
	});
}

export function useCategoryBySlug(slug: string) {
	return useQuery({
		queryKey: categoriesKeys.detail(slug),
		queryFn: () => categoriesApi.getBySlug(slug),
		enabled: Boolean(slug),
	});
}

export function useCategoryQuizzes(
	slug: string,
	filter: Omit<ListQuizzesRequest, 'categorySlug'>,
) {
	return useQuery({
		queryKey: categoriesKeys.quizzes(slug, filter),
		queryFn: () => quizzesApi.getByCategorySlug(slug, filter),
		enabled: Boolean(slug),
		placeholderData: keepPreviousData,
	});
}
