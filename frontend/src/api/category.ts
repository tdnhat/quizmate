import { api } from "@/api";
import { Category, CategoryManageFilters, CategoryPayload } from "@/types/category";
import { PagingResult } from "@/types/quiz";

export const getCategories = async (): Promise<Category[]> => {
    const response = await api.get<Category[]>("/categories");
    return response.data;
};

export const getManageCategories = async (
    filters?: CategoryManageFilters
): Promise<PagingResult<Category>> => {
    const response = await api.get<PagingResult<Category>>("/categories/management", {
        params: filters,
    });
    return response.data;
};

export const getCategoryBySlug = async (slug: string): Promise<Category> => {
    const response = await api.get<Category>(`/categories/by-slug/${slug}`);
    return response.data;
};

export const getFeaturedCategories = async (): Promise<Category[]> => {
    const response = await api.get<Category[]>("/categories/featured");
    return response.data;
};

export const getPopularCategories = async (): Promise<Category[]> => {
    const response = await api.get<Category[]>("/categories/popular");
    return response.data;
};

export const getRecentlyAddedCategories = async (): Promise<Category[]> => {
    const response = await api.get<Category[]>("/categories/recently-added");
    return response.data;
};

export const createCategory = async (payload: CategoryPayload): Promise<Category> => {
    const response = await api.post<Category>("/categories", payload);
    return response.data;
};

export const updateCategory = async (
    id: number,
    payload: CategoryPayload
): Promise<Category> => {
    const response = await api.put<Category>(`/categories/${id}`, payload);
    return response.data;
};

export const toggleFeaturedCategory = async (id: number | string): Promise<Category> => {
    const response = await api.post<Category>(`/categories/${id}/toggle-featured`);
    return response.data;
};

export const toggleActiveCategory = async (id: number): Promise<Category> => {
    const response = await api.post<Category>(`/categories/${id}/toggle-active`);
    return response.data;
};

export const reorderCategories = async (
    items: Array<{ categoryId: number; displayOrder: number }>
): Promise<void> => {
    await api.patch("/categories/display-order", { items });
};

export const deleteCategory = async (
    id: number,
    reassignToCategoryId?: number
): Promise<void> => {
    await api.delete(`/categories/${id}`, {
        params: reassignToCategoryId ? { reassignToCategoryId } : undefined,
    });
};
