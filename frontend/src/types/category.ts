export interface Category {
    id: number;
    name: string;
    description: string;
    colorPreset: string;
    image?: string;
    icon?: string | null;
    parentCategoryId?: number | null;
    parentCategoryName?: string | null;
    displayOrder: number;
    slug: string;
    isFeatured: boolean;
    isActive: boolean;
    createdAt: Date;
    quizCount: number;
    totalQuizCount: number;
    requiresQuizReassignment?: boolean;
}

export interface CategoryPayload {
    name: string;
    description?: string;
    image?: string;
    colorPreset?: string;
    parentCategoryId?: number | null;
    icon?: string | null;
    displayOrder?: number;
}

export interface CategoryManageFilters {
    page?: number;
    pageSize?: number;
    search?: string;
    parentCategoryId?: number;
    isActive?: boolean;
    isFeatured?: boolean;
}
