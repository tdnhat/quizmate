import { lazy } from 'react';

export const HostQuizPage = lazy(() => import('./containers/host-session.container'));
export const JoinQuizPage = lazy(() => import('./containers/join-session.container'));
export const ParticipateQuizPage = lazy(
	() => import('./containers/participate-session.container'),
);
export const QuizSessionReportPage = lazy(() => import('./containers/session-report.container'));
