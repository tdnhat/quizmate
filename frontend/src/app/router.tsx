import { lazy, useEffect } from 'react';
import { createBrowserRouter, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { APP_ROUTES } from '@/config/app-routes';
import { AuthProvider } from '@/features/auth/contexts/AuthContext';
import { CategoriesProvider } from '@/features/categories/contexts/CategoriesContext';
import { QuizzesProvider } from '@/features/quizzes/contexts/QuizzesContext';
import { AppLayout } from '@/layouts/app-layout/app-layout';
import { AuthLayout } from '@/layouts/auth-layout/auth-layout';
import { ForbiddenPage } from '@/layouts/pages/forbidden.page';
import { NotFoundPage } from '@/layouts/pages/not-found.page';
import { PlayLayout } from '@/layouts/play-layout/play-layout';
import { PublicLayout } from '@/layouts/public-layout/public-layout';
import { registerUnauthorizedHandler } from '@/shared/api/http-client';
import { RequireAuth } from '@/shared/auth/require-auth';
import { RequireGuest } from '@/shared/auth/require-guest';
import { RequireRole } from '@/shared/auth/require-role';
import { useSession } from '@/shared/auth/use-session';

const LandingPage = lazy(() =>
	import('@/features/landing/lazy').then((m) => ({ default: m.LandingPage })),
);
const LoginPage = lazy(() =>
	import('@/features/account/lazy').then((m) => ({ default: m.LoginPage })),
);
const RegisterPage = lazy(() =>
	import('@/features/account/lazy').then((m) => ({ default: m.RegisterPage })),
);
const JoinQuizPage = lazy(() =>
	import('@/features/quiz-sessions/lazy').then((m) => ({ default: m.JoinQuizPage })),
);
const ParticipateQuizPage = lazy(() =>
	import('@/features/quiz-sessions/lazy').then((m) => ({
		default: m.ParticipateQuizPage,
	})),
);
const HomePage = lazy(() =>
	import('@/features/discover/lazy').then((m) => ({ default: m.HomePage })),
);
const LibraryPage = lazy(() =>
	import('@/features/library/lazy').then((m) => ({ default: m.LibraryPage })),
);
const SettingsPage = lazy(() =>
	import('@/features/account/lazy').then((m) => ({ default: m.SettingsPage })),
);
const QuizzesPage = lazy(() =>
	import('@/features/quizzes/lazy').then((m) => ({ default: m.QuizzesPage })),
);
const AllQuizzesPage = lazy(() =>
	import('@/features/quizzes/lazy').then((m) => ({ default: m.AllQuizzesPage })),
);
const CreateQuizPage = lazy(() =>
	import('@/features/quiz-studio/lazy').then((m) => ({ default: m.CreateQuizPage })),
);
const EditQuizPage = lazy(() =>
	import('@/features/quiz-studio/lazy').then((m) => ({ default: m.EditQuizPage })),
);
const QuizDetailPage = lazy(() =>
	import('@/features/quizzes/lazy').then((m) => ({ default: m.QuizDetailPage })),
);
const TakeQuizPage = lazy(() =>
	import('@/features/quizzes/lazy').then((m) => ({ default: m.TakeQuizPage })),
);
const HostQuizPage = lazy(() =>
	import('@/features/quiz-sessions/lazy').then((m) => ({ default: m.HostQuizPage })),
);
const QuizResultsPage = lazy(() =>
	import('@/features/quizzes/lazy').then((m) => ({ default: m.QuizResultsPage })),
);
const QuizSessionReportPage = lazy(() =>
	import('@/features/quiz-sessions/lazy').then((m) => ({
		default: m.QuizSessionReportPage,
	})),
);
const CategoriesPage = lazy(() =>
	import('@/features/categories/lazy').then((m) => ({ default: m.CategoriesPage })),
);
const AllCategoriesPage = lazy(() =>
	import('@/features/categories/lazy').then((m) => ({ default: m.AllCategoriesPage })),
);
const CategoryDetailPage = lazy(() =>
	import('@/features/categories/lazy').then((m) => ({ default: m.CategoryDetailPage })),
);
const CategoryManagementPage = lazy(() =>
	import('@/features/category-management/lazy').then((m) => ({
		default: m.CategoryManagementPage,
	})),
);
const UiGalleryPage = lazy(() => import('./ui-gallery.page'));

function UnauthorizedBridge() {
	const { clearSession } = useSession();
	const navigate = useNavigate();
	const location = useLocation();

	useEffect(() => {
		registerUnauthorizedHandler(() => {
			clearSession();
			const returnUrl = encodeURIComponent(`${location.pathname}${location.search}`);
			navigate(`${APP_ROUTES.login}?returnUrl=${returnUrl}`, { replace: true });
		});
	}, [clearSession, navigate, location.pathname, location.search]);

	return null;
}

function RootProviders() {
	return (
		<AuthProvider>
			<CategoriesProvider>
				<QuizzesProvider>
					<UnauthorizedBridge />
					<Outlet />
				</QuizzesProvider>
			</CategoriesProvider>
		</AuthProvider>
	);
}

const devRoutes = import.meta.env.DEV
	? [{ path: APP_ROUTES.uiGallery, element: <UiGalleryPage /> }]
	: [];

export const router = createBrowserRouter([
	{
		element: <RootProviders />,
		children: [
			{
				element: <PublicLayout />,
				children: [{ path: APP_ROUTES.landing, element: <LandingPage /> }],
			},
			{
				element: <PlayLayout />,
				children: [
					{ path: '/join/:joinCode', element: <JoinQuizPage /> },
					{ path: '/quizzes/participate/:sessionId', element: <ParticipateQuizPage /> },
				],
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
				element: <RequireAuth />,
				children: [
					{
						element: <AppLayout />,
						children: [
							{ path: APP_ROUTES.home, element: <HomePage /> },
							{ path: APP_ROUTES.library, element: <LibraryPage /> },
							{ path: APP_ROUTES.settings, element: <SettingsPage /> },
							{ path: APP_ROUTES.quizzes, element: <QuizzesPage /> },
							{ path: APP_ROUTES.quizzesAll, element: <AllQuizzesPage /> },
							{ path: APP_ROUTES.quizCreate, element: <CreateQuizPage /> },
							{ path: '/quizzes/:id/edit', element: <EditQuizPage /> },
							{ path: '/quizzes/:quizSlug', element: <QuizDetailPage /> },
							{ path: '/quizzes/:quizSlug/take', element: <TakeQuizPage /> },
							{ path: '/quizzes/:quizSlug/host', element: <HostQuizPage /> },
							{
								path: '/quizzes/:quizSlug/results/:resultId',
								element: <QuizResultsPage />,
							},
							{
								path: '/quiz-sessions/:sessionId/report',
								element: <QuizSessionReportPage />,
							},
							{ path: APP_ROUTES.categories, element: <CategoriesPage /> },
							{ path: APP_ROUTES.categoriesAll, element: <AllCategoriesPage /> },
							{ path: '/categories/:slug', element: <CategoryDetailPage /> },
							{
								element: <RequireRole role="Admin" />,
								children: [
									{
										path: APP_ROUTES.adminCategories,
										element: <CategoryManagementPage />,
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
