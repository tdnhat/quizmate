import { lazy, Suspense } from 'react';
import { createBrowserRouter } from 'react-router-dom';
import { APP_ROUTES } from '@/config/routes';
import { AppShell } from '@/layouts/app-shell';
import { FocusedLayout } from '@/layouts/focused-layout';
import { RequireAuth, RequireGuest, RequireRole } from '@/shared/auth/guards';
import { ForbiddenPage, NotFoundPage } from '@/features/auth-public/error-pages';
import { ShellSkeleton } from '@/shared/ui';
import { HomeDispatcher } from './home-dispatcher';
import { AppRouteError, RootProviders } from './providers';

const UiGalleryPage = lazy(() => import('./ui-gallery.page'));
const LandingPage = lazy(() => import('@/features/auth-public/landing.page'));
const LoginPage = lazy(() => import('@/features/auth-public/login.page'));
const RegisterPage = lazy(() => import('@/features/auth-public/register.page'));
const OnboardingPage = lazy(() => import('@/features/auth-public/onboarding.page'));
const CompleteUpgradePage = lazy(() => import('@/features/auth-public/complete-upgrade.page'));
const SubjectsPage = lazy(() => import('@/features/discover/subjects.page'));
const SubjectDetailPage = lazy(() => import('@/features/discover/subject-detail.page'));
const QuizzesPage = lazy(() => import('@/features/discover/quizzes.page'));
const QuizDetailPage = lazy(() => import('@/features/discover/quiz-detail.page'));
const ReviewDetailPage = lazy(() => import('@/features/discover/review-detail.page'));
const TakeQuizPage = lazy(() => import('@/features/learning/take-quiz.page'));
const QuizResultsPage = lazy(() => import('@/features/learning/quiz-results.page'));
const LearningPage = lazy(() => import('@/features/learning/learning.page'));
const AiTutorPage = lazy(() => import('@/features/learning/ai-tutor.page'));
const LibraryPage = lazy(() => import('@/features/personal-family/library.page'));
const SettingsPage = lazy(() => import('@/features/personal-family/settings.page'));
const FamilyPage = lazy(() => import('@/features/personal-family/family.page'));
const ClassroomsPage = lazy(() => import('@/features/classrooms/classrooms.page'));
const ClassroomDetailPage = lazy(() => import('@/features/classrooms/classroom-detail.page'));
const HeatmapPage = lazy(() => import('@/features/classrooms/heatmap.page'));
const AssignmentsPage = lazy(() => import('@/features/assignments/assignments.page'));
const AssignmentDetailPage = lazy(() => import('@/features/assignments/assignment-detail.page'));
const AssignmentTakePage = lazy(() => import('@/features/assignments/assignment-take.page'));
const SubmissionsPage = lazy(() => import('@/features/assignments/submissions.page'));
const SubmissionDetailPage = lazy(() => import('@/features/assignments/submission-detail.page'));
const HostPickerPage = lazy(() => import('@/features/live-sessions/host-picker.page'));
const HostConfigPage = lazy(() => import('@/features/live-sessions/host-config.page'));
const HostSessionPage = lazy(() => import('@/features/live-sessions/host-session.page'));
const JoinSessionPage = lazy(() => import('@/features/live-sessions/join-session.page'));
const ParticipateSessionPage = lazy(() => import('@/features/live-sessions/participate-session.page'));
const SessionReportPage = lazy(() => import('@/features/live-sessions/session-report.page'));
const StudioHomePage = lazy(() => import('@/features/studio/studio-home.page'));
const StudioEditorPage = lazy(() => import('@/features/studio/studio-editor.page'));
const QuestionBankPage = lazy(() => import('@/features/studio/question-bank.page'));
const ExamMatrixPage = lazy(() => import('@/features/studio/exam-matrix.page'));
const AdminQuizzesPage = lazy(() => import('@/features/admin/admin-quizzes.page'));
const AdminResultsPage = lazy(() => import('@/features/admin/admin-results.page'));
const AdminCurriculumPage = lazy(() => import('@/features/admin/admin-curriculum.page'));
const ArcadeHomePage = lazy(() => import('@/features/arcade/arcade-home.page'));
const ArcadeTopicPage = lazy(() => import('@/features/arcade/arcade-topic.page'));
const ArcadeSessionPage = lazy(() => import('@/features/arcade/arcade-session.page'));
const ArcadeSummaryPage = lazy(() => import('@/features/arcade/arcade-summary.page'));
const ArcadeHistoryPage = lazy(() => import('@/features/arcade/arcade-history.page'));
const TreasureIslandPage = lazy(() => import('@/features/arcade/treasure-island.page'));

const devRoutes = import.meta.env.DEV
	? [
			{
				path: APP_ROUTES.uiGallery,
				element: (
					<Suspense fallback={<ShellSkeleton />}>
						<UiGalleryPage />
					</Suspense>
				),
			},
		]
	: [];

export const router = createBrowserRouter([
	{
		element: <RootProviders />,
		errorElement: <AppRouteError />,
		children: [
			// Focused: Public Landing
			{
				element: <FocusedLayout />,
				children: [
					{
						path: APP_ROUTES.landing,
						element: (
							<Suspense fallback={<ShellSkeleton />}>
								<LandingPage />
							</Suspense>
						),
					},
					{
						path: APP_ROUTES.completeUpgrade,
						element: (
							<Suspense fallback={<ShellSkeleton />}>
								<CompleteUpgradePage />
							</Suspense>
						),
					},
					{
						path: '/join/:joinCode',
						element: (
							<Suspense fallback={<ShellSkeleton />}>
								<JoinSessionPage />
							</Suspense>
						),
					},
					{
						path: '/quizzes/participate/:sessionId',
						element: (
							<Suspense fallback={<ShellSkeleton />}>
								<ParticipateSessionPage />
							</Suspense>
						),
					},
				],
			},

			// Focused: Guest Auth (1-column across 3 breakpoints per light-cyan.md)
			{
				element: <RequireGuest />,
				children: [
					{
						element: <FocusedLayout />,
						children: [
							{
								path: APP_ROUTES.login,
								element: (
									<Suspense fallback={<ShellSkeleton />}>
										<LoginPage />
									</Suspense>
								),
							},
							{
								path: APP_ROUTES.register,
								element: (
									<Suspense fallback={<ShellSkeleton />}>
										<RegisterPage />
									</Suspense>
								),
							},
						],
					},
				],
			},

			// Focused: Authenticated (Take, AI Tutor, Live Host, Studio, Arcade Play/Map)
			{
				element: <RequireAuth />,
				children: [
					{
						element: <FocusedLayout />,
						children: [
							{
								path: APP_ROUTES.onboarding,
								element: (
									<Suspense fallback={<ShellSkeleton />}>
										<OnboardingPage />
									</Suspense>
								),
							},
							{
								path: '/quizzes/:quizId/take',
								element: (
									<Suspense fallback={<ShellSkeleton />}>
										<TakeQuizPage />
									</Suspense>
								),
							},
							{
								path: '/assignments/:assignmentId/take',
								element: (
									<Suspense fallback={<ShellSkeleton />}>
										<AssignmentTakePage />
									</Suspense>
								),
							},
							{
								path: APP_ROUTES.aiTutor,
								element: (
									<Suspense fallback={<ShellSkeleton />}>
										<AiTutorPage />
									</Suspense>
								),
							},
							{
								path: '/quizzes/:quizId/host',
								element: (
									<Suspense fallback={<ShellSkeleton />}>
										<HostConfigPage />
									</Suspense>
								),
							},
							{
								path: '/quiz-sessions/:sessionId/host',
								element: (
									<Suspense fallback={<ShellSkeleton />}>
										<HostSessionPage />
									</Suspense>
								),
							},
							{
								path: '/studio/quizzes/:id',
								element: (
									<Suspense fallback={<ShellSkeleton />}>
										<StudioEditorPage />
									</Suspense>
								),
							},
						],
					},
					{
						element: <FocusedLayout arcade />,
						children: [
							{
								path: '/arcade/sessions/:sessionId',
								element: (
									<Suspense fallback={<ShellSkeleton />}>
										<ArcadeSessionPage />
									</Suspense>
								),
							},
							{
								path: '/arcade/sessions/:sessionId/summary',
								element: (
									<Suspense fallback={<ShellSkeleton />}>
										<ArcadeSummaryPage />
									</Suspense>
								),
							},
							{
								path: APP_ROUTES.treasureIsland,
								element: (
									<Suspense fallback={<ShellSkeleton />}>
										<TreasureIslandPage />
									</Suspense>
								),
							},
						],
					},
				],
			},

			// Unified 3-breakpoint App Shell
			{
				element: <AppShell />,
				children: [
					{
						path: APP_ROUTES.subjects,
						element: (
							<Suspense fallback={<ShellSkeleton />}>
								<SubjectsPage />
							</Suspense>
						),
					},
					{
						path: '/subjects/:slug',
						element: (
							<Suspense fallback={<ShellSkeleton />}>
								<SubjectDetailPage />
							</Suspense>
						),
					},
					{
						path: APP_ROUTES.quizzes,
						element: (
							<Suspense fallback={<ShellSkeleton />}>
								<QuizzesPage />
							</Suspense>
						),
					},
					{
						path: APP_ROUTES.quizzesAll,
						element: (
							<Suspense fallback={<ShellSkeleton />}>
								<QuizzesPage />
							</Suspense>
						),
					},
					{
						path: '/quizzes/:quizId',
						element: (
							<Suspense fallback={<ShellSkeleton />}>
								<QuizDetailPage />
							</Suspense>
						),
					},
					{
						path: '/quizzes/by-slug/:slug',
						element: (
							<Suspense fallback={<ShellSkeleton />}>
								<QuizDetailPage />
							</Suspense>
						),
					},
					{
						path: '/quizzes/:quizId/reviews/:reviewId',
						element: (
							<Suspense fallback={<ShellSkeleton />}>
								<ReviewDetailPage />
							</Suspense>
						),
					},
					{
						element: <RequireAuth />,
						children: [
							{
								path: APP_ROUTES.home,
								element: <HomeDispatcher />,
							},
							{
								path: APP_ROUTES.learning,
								element: (
									<Suspense fallback={<ShellSkeleton />}>
										<LearningPage />
									</Suspense>
								),
							},
							{
								path: APP_ROUTES.arcade,
								element: (
									<Suspense fallback={<ShellSkeleton />}>
										<ArcadeHomePage />
									</Suspense>
								),
							},
							{
								path: '/arcade/topics/:topicId',
								element: (
									<Suspense fallback={<ShellSkeleton />}>
										<ArcadeTopicPage />
									</Suspense>
								),
							},
							{
								path: APP_ROUTES.arcadeHistory,
								element: (
									<Suspense fallback={<ShellSkeleton />}>
										<ArcadeHistoryPage />
									</Suspense>
								),
							},
							{
								path: APP_ROUTES.library,
								element: (
									<Suspense fallback={<ShellSkeleton />}>
										<LibraryPage />
									</Suspense>
								),
							},
							{
								path: APP_ROUTES.settings,
								element: (
									<Suspense fallback={<ShellSkeleton />}>
										<SettingsPage />
									</Suspense>
								),
							},
							{
								path: APP_ROUTES.family,
								element: (
									<Suspense fallback={<ShellSkeleton />}>
										<FamilyPage />
									</Suspense>
								),
							},
							{
								path: APP_ROUTES.classrooms,
								element: (
									<Suspense fallback={<ShellSkeleton />}>
										<ClassroomsPage />
									</Suspense>
								),
							},
							{
								path: '/classrooms/:classroomId',
								element: (
									<Suspense fallback={<ShellSkeleton />}>
										<ClassroomDetailPage />
									</Suspense>
								),
							},
							{
								path: '/classrooms/:classroomId/heatmap',
								element: (
									<Suspense fallback={<ShellSkeleton />}>
										<HeatmapPage />
									</Suspense>
								),
							},
							{
								path: APP_ROUTES.assignments,
								element: (
									<Suspense fallback={<ShellSkeleton />}>
										<AssignmentsPage />
									</Suspense>
								),
							},
							{
								path: '/classrooms/:classroomId/assignments',
								element: (
									<Suspense fallback={<ShellSkeleton />}>
										<AssignmentsPage />
									</Suspense>
								),
							},
							{
								path: '/assignments/:assignmentId',
								element: (
									<Suspense fallback={<ShellSkeleton />}>
										<AssignmentDetailPage />
									</Suspense>
								),
							},
							{
								path: APP_ROUTES.submissions,
								element: (
									<Suspense fallback={<ShellSkeleton />}>
										<SubmissionsPage />
									</Suspense>
								),
							},
							{
								path: '/assignments/:assignmentId/submissions/:studentId',
								element: (
									<Suspense fallback={<ShellSkeleton />}>
										<SubmissionDetailPage />
									</Suspense>
								),
							},
							{
								path: APP_ROUTES.hostPicker,
								element: (
									<Suspense fallback={<ShellSkeleton />}>
										<HostPickerPage />
									</Suspense>
								),
							},
							{
								path: '/quiz-sessions/:sessionId/report',
								element: (
									<Suspense fallback={<ShellSkeleton />}>
										<SessionReportPage />
									</Suspense>
								),
							},
							{
								path: '/quizzes/:quizId/results/:resultId',
								element: (
									<Suspense fallback={<ShellSkeleton />}>
										<QuizResultsPage />
									</Suspense>
								),
							},
							{
								path: APP_ROUTES.studio,
								element: (
									<Suspense fallback={<ShellSkeleton />}>
										<StudioHomePage />
									</Suspense>
								),
							},
							{
								path: APP_ROUTES.examMatrix,
								element: (
									<Suspense fallback={<ShellSkeleton />}>
										<ExamMatrixPage />
									</Suspense>
								),
							},
							{
								path: APP_ROUTES.questionBank,
								element: (
									<Suspense fallback={<ShellSkeleton />}>
										<QuestionBankPage />
									</Suspense>
								),
							},
							{
								path: '/question-bank/:itemId',
								element: (
									<Suspense fallback={<ShellSkeleton />}>
										<QuestionBankPage />
									</Suspense>
								),
							},
							{
								element: <RequireRole role="Admin" />,
								children: [
									{
										path: APP_ROUTES.adminQuizzes,
										element: (
											<Suspense fallback={<ShellSkeleton />}>
												<AdminQuizzesPage />
											</Suspense>
										),
									},
									{
										path: APP_ROUTES.adminResults,
										element: (
											<Suspense fallback={<ShellSkeleton />}>
												<AdminResultsPage />
											</Suspense>
										),
									},
									{
										path: '/admin/results/:resultId',
										element: (
											<Suspense fallback={<ShellSkeleton />}>
												<AdminResultsPage />
											</Suspense>
										),
									},
									{
										path: APP_ROUTES.adminCurriculum,
										element: (
											<Suspense fallback={<ShellSkeleton />}>
												<AdminCurriculumPage />
											</Suspense>
										),
									},
								],
							},
						],
					},
				],
			},

			...devRoutes,

			{
				path: APP_ROUTES.forbidden,
				element: <ForbiddenPage />,
			},
			{
				path: '*',
				element: <NotFoundPage />,
			},
		],
	},
]);
