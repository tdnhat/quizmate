import { RootProviders, RequireDevelopmentMode } from './route-providers';
import { AppLoadError } from './app-error-boundary';
import { lazy } from 'react';
import { createBrowserRouter } from 'react-router-dom';
import { APP_ROUTES } from '@/config/app-routes';
import { LoginPage, RegisterPage, SettingsPage } from '@/features/account/lazy';
import {
	ArcadeHistoryPage,
	ArcadeHomePage,
	ArcadeSessionPage,
	ArcadeSummaryPage,
	ArcadeTopicPage,
} from '@/features/arcade';
import { CurriculumManagementPage } from '@/features/curriculum-management/lazy';
import { SubjectsPage, SubjectDetailPage } from '@/features/curriculum/lazy';
import { HomePage } from '@/features/discover/lazy';
import { LandingPage } from '@/features/landing/lazy';
import { ReviewDetailPage } from '@/features/reviews/lazy';
import { FamilyPage, CompleteUpgradePage } from '@/features/family/lazy';
import { LearningPage, HeatmapPage } from '@/features/analytics/lazy';
import {
	SubmissionsPage,
	AssignmentsPage,
	AssignmentPage,
	AssignmentTakePage,
} from '@/features/assignments/lazy';
import { ClassroomsPage, ClassroomDetailPage } from '@/features/classrooms/lazy';
import { HostPickerPage, LibraryPage } from '@/features/library/lazy';
import {
	JoinQuizPage,
	ParticipateQuizPage,
	HostQuizPage,
	HostSessionPage,
	QuizSessionReportPage,
} from '@/features/quiz-sessions/lazy';
import { QuestionBankPage } from '@/features/question-bank/lazy';
import { CreateQuizPage, EditQuizPage } from '@/features/quiz-studio/lazy';
import {
	QuizzesPage,
	AdminQuizzesPage,
	AdminResultsPage,
	AllQuizzesPage,
	QuizDetailPage,
	TakeQuizPage,
	QuizResultsPage,
} from '@/features/quizzes/lazy';
import { AppLayout } from '@/layouts/app-layout/app-layout';
import { AuthLayout } from '@/layouts/auth-layout/auth-layout';
import { ForbiddenPage } from '@/layouts/pages/forbidden.page';
import { NotFoundPage } from '@/layouts/pages/not-found.page';
import { FocusLayout, PlayLayout } from '@/layouts/play-layout/play-layout';
import { PublicLayout } from '@/layouts/public-layout/public-layout';
import { RequireAuth } from '@/shared/auth/require-auth';
import { RequireGuest } from '@/shared/auth/require-guest';
import { RequireRole } from '@/shared/auth/require-role';

const UiGalleryPage = lazy(() => import('./ui-gallery.page'));

const devRoutes = import.meta.env.DEV
	? [
			{ path: APP_ROUTES.uiGallery, element: <UiGalleryPage /> },
			{
				path: APP_ROUTES.arcadePrototype,
				Component: lazy(() => import('@/features/arcade/pages/treasure.page')),
			},
			{
				path: APP_ROUTES.arcadePrototype + '/classic',
				Component: lazy(
					() => import('@/features/arcade/pages/prototype/arcade-prototype.page'),
				),
			},
		]
	: [];

const arcadeFocusRoutes = [
	{
		element: <RequireRole role="Student" />,
		children: [
			{
				element: <RequireDevelopmentMode />,
				children: [
					{ path: '/arcade/sessions/:sessionId', element: <ArcadeSessionPage /> },
					{
						path: APP_ROUTES.treasureIsland,
						Component: lazy(() => import('@/features/arcade/pages/treasure.page')),
					},
				],
			},
		],
	},
];
const arcadeAppRoutes = [
	{
		element: <RequireRole role="Student" />,
		children: [
			{
				element: <RequireDevelopmentMode />,
				children: [
					{ path: APP_ROUTES.arcade, element: <ArcadeHomePage /> },
					{ path: '/arcade/topics/:topicId', element: <ArcadeTopicPage /> },
					{ path: APP_ROUTES.arcadeHistory, element: <ArcadeHistoryPage /> },
					{ path: '/arcade/sessions/:sessionId/summary', element: <ArcadeSummaryPage /> },
				],
			},
		],
	},
];

export const router = createBrowserRouter([
	{
		element: <RootProviders />,
		errorElement: <AppLoadError />,
		children: [
			{
				element: <PublicLayout />,
				children: [{ path: APP_ROUTES.landing, element: <LandingPage /> }],
			},
			{
				element: <RequireAuth />,
				children: [
					{
						element: <FocusLayout />,
						children: [
							{ path: APP_ROUTES.quizCreate, element: <CreateQuizPage /> },
							{ path: '/studio/quizzes/:id', element: <EditQuizPage /> },
							{ path: '/quizzes/create', element: <CreateQuizPage /> },
							{ path: '/quizzes/:id/edit', element: <EditQuizPage /> },
							{ path: '/quizzes/:quizId/take', element: <TakeQuizPage /> },
							{
								path: '/assignments/:assignmentId/take',
								element: <AssignmentTakePage />,
							},
							...arcadeFocusRoutes,
						],
					},
					{
						element: <PlayLayout host />,
						children: [
							{ path: '/quizzes/:quizId/host', element: <HostQuizPage /> },
							{
								path: '/quiz-sessions/:sessionId/host',
								element: <HostSessionPage />,
							},
						],
					},
				],
			},
			{
				element: <PlayLayout />,
				children: [
					{ path: '/join/:joinCode', element: <JoinQuizPage /> },
					{ path: '/quizzes/participate/:sessionId', element: <ParticipateQuizPage /> },
				],
			},
			{
				element: <AuthLayout />,
				children: [{ path: APP_ROUTES.completeUpgrade, element: <CompleteUpgradePage /> }],
			},
			{
				element: <RequireGuest />,
				children: [
					{
						element: <AuthLayout />,
						children: [
							{ path: APP_ROUTES.login, element: <LoginPage /> },
							{ path: APP_ROUTES.register, element: <RegisterPage /> },
						],
					},
				],
			},
			{
				// One shell for everyone: browse pages are public, the rest needs a signed-in user.
				element: <AppLayout />,
				children: [
					{ path: APP_ROUTES.subjects, element: <SubjectsPage /> },
					{ path: '/subjects/:slug', element: <SubjectDetailPage /> },
					{ path: APP_ROUTES.quizzes, element: <QuizzesPage /> },
					{ path: APP_ROUTES.quizzesAll, element: <AllQuizzesPage /> },
					{ path: '/quizzes/:quizId', element: <QuizDetailPage /> },
					{ path: '/quizzes/by-slug/:slug', element: <QuizDetailPage /> },
					{ path: '/quizzes/:quizId/reviews/:reviewId', element: <ReviewDetailPage /> },
					{
						element: <RequireAuth />,
						children: [
							{ path: APP_ROUTES.home, element: <HomePage /> },
							{ path: APP_ROUTES.family, element: <FamilyPage /> },
							{ path: APP_ROUTES.learning, element: <LearningPage /> },
							{ path: '/classrooms/:classroomId/heatmap', element: <HeatmapPage /> },
							{ path: APP_ROUTES.assignments, element: <AssignmentsPage /> },
							{ path: APP_ROUTES.submissions, element: <SubmissionsPage /> },
							{ path: APP_ROUTES.hostPicker, element: <HostPickerPage /> },
							{
								path: '/assignments/:assignmentId/submissions/:studentId',
								element: <AssignmentPage />,
							},
							{ path: '/assignments/:assignmentId', element: <AssignmentPage /> },
							{
								path: '/classrooms/:classroomId/assignments',
								element: <AssignmentsPage />,
							},
							{ path: APP_ROUTES.classrooms, element: <ClassroomsPage /> },
							{ path: '/classrooms/:classroomId', element: <ClassroomDetailPage /> },
							{
								path: APP_ROUTES.questionBankItem(':itemId?'),
								element: <QuestionBankPage />,
							},
							{ path: APP_ROUTES.library, element: <LibraryPage /> },
							{ path: APP_ROUTES.settings, element: <SettingsPage /> },
							...arcadeAppRoutes,
							{
								path: '/quizzes/:quizId/results/:resultId',
								element: <QuizResultsPage />,
							},
							{
								path: '/quiz-sessions/:sessionId/report',
								element: <QuizSessionReportPage />,
							},
							{
								element: <RequireRole role="Admin" />,
								children: [
									{
										path: APP_ROUTES.adminQuizzes,
										element: <AdminQuizzesPage />,
									},
									{
										path: APP_ROUTES.adminResults,
										element: <AdminResultsPage />,
									},
									{
										path: '/admin/results/:resultId',
										element: <AdminResultsPage />,
									},
									{
										path: APP_ROUTES.adminCurriculum,
										element: <CurriculumManagementPage />,
									},
								],
							},
						],
					},
				],
			},
			...devRoutes,
			{ path: APP_ROUTES.forbidden, element: <ForbiddenPage /> },
			{ path: APP_ROUTES.notFound, element: <NotFoundPage /> },
			{ path: '*', element: <NotFoundPage /> },
		],
	},
]);
