import { lazy } from 'react';

export const CategoryManagementPage = lazy(
	() => import('./containers/category-management.container'),
);
