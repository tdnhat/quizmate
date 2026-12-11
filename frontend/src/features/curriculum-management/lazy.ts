import { lazy } from 'react';

export const CurriculumManagementPage = lazy(
	() => import('./containers/curriculum-management.container'),
);
