import { lazy } from 'react';

export const CategoriesPage = lazy(() => import('./containers/categories-overview.container'));
export const AllCategoriesPage = lazy(() => import('./containers/all-categories.container'));
export const CategoryDetailPage = lazy(() => import('./containers/category-detail.container'));
