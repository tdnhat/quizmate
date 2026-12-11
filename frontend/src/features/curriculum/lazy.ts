import { lazy } from 'react';

export const SubjectsPage = lazy(() => import('./containers/subjects-overview.container'));
export const SubjectDetailPage = lazy(() => import('./containers/subject-detail.container'));
