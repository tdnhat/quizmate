import { lazy } from 'react';

export const QuizzesPage = lazy(() => import('./containers/quizzes-overview.container'));
export const AllQuizzesPage = lazy(() => import('./containers/all-quizzes.container'));
export const QuizDetailPage = lazy(() => import('./containers/quiz-detail.container'));
export const TakeQuizPage = lazy(() => import('./containers/take-quiz.container'));
export const QuizResultsPage = lazy(() => import('./containers/quiz-results.container'));
export const AdminQuizzesPage = lazy(() => import('./containers/admin-quizzes.container'));
export const AdminResultsPage = lazy(() => import('./containers/admin-results.container'));
