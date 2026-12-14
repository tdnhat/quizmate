import { lazy } from 'react';
export const ArcadeHomePage = lazy(() => import('./containers/arcade-home.container'));
export const ArcadeTopicPage = lazy(() => import('./containers/arcade-topic.container'));
export const ArcadeSessionPage = lazy(() => import('./containers/arcade-session.container'));
export const ArcadeSummaryPage = lazy(() => import('./containers/arcade-summary.container'));
export const ArcadeHistoryPage = lazy(() => import('./containers/arcade-history.container'));
