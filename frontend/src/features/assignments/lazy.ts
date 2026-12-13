import { lazy } from 'react';
export const AssignmentsPage = lazy(() => import('./containers/assignments.container'));
export const AssignmentPage = lazy(() => import('./containers/assignment-detail.container'));
export const AssignmentTakePage = lazy(() => import('./containers/assignment-take.container'));
