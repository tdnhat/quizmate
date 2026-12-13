import { QuestionContent, QuestionMedia } from '@/shared/ui/question-content';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { APP_ROUTES } from '@/config/app-routes';
import { parseEntityId } from '@/lib/entity-id';
import { QuizLeaderboardContainer } from '@/features/leaderboards';
import { libraryApi, libraryKeys } from '@/features/library';
import { QuizReviewsContainer } from '@/features/reviews';
import { cn } from '@/lib/cn';
import { useSession } from '@/shared/auth/use-session';
import { BookOpen, Bookmark, Clock, Pencil, Play, Radio, Star, Users } from '@/shared/icons';
import { notify } from '@/shared/notify';
import {
	Breadcrumb,
	BreadcrumbItem,
	BreadcrumbLink,
	BreadcrumbList,
	BreadcrumbPage,
	BreadcrumbSeparator,
} from '@/shared/ui/breadcrumb';
import { Button } from '@/shared/ui/button';
import { Card, CardContent, CardHeader } from '@/shared/ui/card';
import { LoadError } from '@/shared/ui/load-error';
import { PageLoader } from '@/shared/ui/page-loader';
import { StatusBadge } from '@/shared/ui/status-badge';
import { QUIZ_DETAIL_MESSAGES, QUIZZES_BROWSE_MESSAGES } from '../configurations/messages.const';
import { useQuizById } from '../hooks/quizzes.queries';

export function QuizDetailContainer() {
	const { quizId: rawQuizId } = useParams<{ quizId: string }>();
	const quizId = parseEntityId(rawQuizId);
	const navigate = useNavigate();
	const queryClient = useQueryClient();
	const { user, isAuthenticated } = useSession();

	const quizQuery = useQuizById(quizId);
	const quiz = quizQuery.data;

	const savedStatusQuery = useQuery({
		queryKey: libraryKeys.savedStatus(quiz?.id ?? 0),
		queryFn: () => libraryApi.getSavedQuizStatus(quiz!.id),
		enabled: Boolean(isAuthenticated && quiz?.id),
	});

	const toggleSavedMutation = useMutation({
		mutationFn: (quizId: number) => libraryApi.toggleSavedQuiz(quizId),
		onSuccess: (result, quizId) => {
			queryClient.setQueryData(libraryKeys.savedStatus(quizId), result);
			void queryClient.invalidateQueries({ queryKey: libraryKeys.all });
			notify.success(
				result.isSaved
					? QUIZ_DETAIL_MESSAGES.savedSuccess
					: QUIZ_DETAIL_MESSAGES.unsavedSuccess,
			);
		},
	});

	if (!quizId)
		return (
			<div className="container mx-auto max-w-3xl space-y-4 p-4">
				<h1 className="text-xl font-semibold">{QUIZ_DETAIL_MESSAGES.notFoundTitle}</h1>
				<p>{QUIZ_DETAIL_MESSAGES.legacy}</p>
				<Button asChild>
					<Link to={APP_ROUTES.quizzesAll}>{QUIZ_DETAIL_MESSAGES.browse}</Link>
				</Button>
			</div>
		);
	if (quizQuery.isLoading) {
		return <PageLoader />;
	}

	if (quizQuery.isError || !quiz) {
		return (
			<div className="container mx-auto max-w-6xl p-4">
				<LoadError
					mode="page"
					title={QUIZ_DETAIL_MESSAGES.notFoundTitle}
					message={QUIZ_DETAIL_MESSAGES.notFoundMessage}
					onRetry={() => void quizQuery.refetch()}
				/>
			</div>
		);
	}

	const isOwner = user?.id === quiz.owner.id;
	const isSaved = savedStatusQuery.data?.isSaved ?? false;
	// Only a published quiz can be taken or hosted; owners also open their drafts here.
	const isPlayable = quiz.status === 'Published';
	const statusLabel = QUIZ_DETAIL_MESSAGES.statusBadge[quiz.status];

	return (
		<div className="container mx-auto max-w-6xl space-y-6 p-4">
			<Breadcrumb>
				<BreadcrumbList>
					<BreadcrumbItem>
						<BreadcrumbLink asChild>
							<Link to={APP_ROUTES.home}>
								{QUIZZES_BROWSE_MESSAGES.breadcrumbHome}
							</Link>
						</BreadcrumbLink>
					</BreadcrumbItem>
					<BreadcrumbSeparator />
					<BreadcrumbItem>
						<BreadcrumbLink asChild>
							<Link to={APP_ROUTES.quizzes}>
								{QUIZZES_BROWSE_MESSAGES.breadcrumbQuizzes}
							</Link>
						</BreadcrumbLink>
					</BreadcrumbItem>
					<BreadcrumbSeparator />
					<BreadcrumbItem>
						<BreadcrumbPage>{quiz.title}</BreadcrumbPage>
					</BreadcrumbItem>
				</BreadcrumbList>
			</Breadcrumb>

			<Card className="py-0">
				<CardContent
					className={cn(
						'grid gap-5 p-4 sm:p-6',
						quiz.thumbnail && 'md:grid-cols-[minmax(0,240px)_minmax(0,1fr)]',
					)}
				>
					{quiz.thumbnail && (
						<img
							src={quiz.thumbnail}
							alt=""
							className="aspect-video w-full rounded-md object-cover"
						/>
					)}

					<div className="flex min-w-0 flex-col justify-between gap-5">
						<div className="space-y-2.5">
							<div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-sm text-text-secondary">
								{statusLabel && (
									<StatusBadge
										tone={quiz.status === 'Draft' ? 'warning' : 'neutral'}
									>
										{statusLabel}
									</StatusBadge>
								)}
								<span className="[overflow-wrap:anywhere]">{quiz.subjectName}</span>
								{quiz.primaryTopicName && (
									<span className="[overflow-wrap:anywhere]">
										· {quiz.primaryTopicName}
									</span>
								)}
								{quiz.difficulty && <span>· {quiz.difficulty}</span>}
								{quiz.rating > 0 && (
									<span className="inline-flex items-center gap-1">
										<Star
											className="size-3.5 text-warning"
											aria-hidden="true"
										/>
										<span className="sr-only">
											{QUIZZES_BROWSE_MESSAGES.ratingLabel}
										</span>{' '}
										{quiz.rating.toFixed(1)}
									</span>
								)}
							</div>

							<div className="flex min-w-0 items-start gap-2.5">
								{!quiz.thumbnail && (
									<BookOpen
										className="mt-1.5 size-5 shrink-0 text-brand"
										aria-hidden="true"
									/>
								)}
								<h1 className="min-w-0 text-2xl leading-tight font-semibold text-text-primary [overflow-wrap:anywhere] sm:text-3xl">
									{quiz.title}
								</h1>
							</div>
							{quiz.description && (
								<p className="text-sm text-text-secondary">{quiz.description}</p>
							)}

							<div className="flex flex-wrap items-center gap-4 text-xs text-text-muted">
								<span className="flex items-center gap-1">
									<BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
									{QUIZ_DETAIL_MESSAGES.questionsCount(quiz.questionCount)}
								</span>
								<span className="flex items-center gap-1">
									<Clock className="h-3.5 w-3.5" aria-hidden="true" />
									{quiz.timeMinutes
										? QUIZ_DETAIL_MESSAGES.timeLimit(quiz.timeMinutes)
										: QUIZ_DETAIL_MESSAGES.noTimeLimit}
								</span>
								<span className="flex items-center gap-1">
									<Users className="h-3.5 w-3.5" aria-hidden="true" />
									{QUIZ_DETAIL_MESSAGES.completions(quiz.completions)}
								</span>
								<span>{QUIZ_DETAIL_MESSAGES.passingScore(quiz.passingScore)}</span>
							</div>

							<p className="text-xs text-text-muted">
								{QUIZ_DETAIL_MESSAGES.createdBy(
									quiz.owner.displayName || quiz.owner.userName || '',
								)}
							</p>
						</div>

						<div className="flex flex-wrap items-center gap-3">
							{isPlayable ? (
								<>
									<Button
										type="button"
										className="bg-brand text-brand-foreground hover:bg-brand-hover"
										onClick={() => navigate(APP_ROUTES.quizTake(quiz.id))}
									>
										<Play className="mr-1.5 h-4 w-4" aria-hidden="true" />
										{QUIZ_DETAIL_MESSAGES.startQuizButton}
									</Button>

									<Button
										type="button"
										variant="outline"
										onClick={() => navigate(APP_ROUTES.quizHost(quiz.id))}
									>
										<Radio className="mr-1.5 h-4 w-4" aria-hidden="true" />
										{QUIZ_DETAIL_MESSAGES.hostSessionButton}
									</Button>
								</>
							) : (
								<p className="w-full text-sm text-text-secondary">
									{QUIZ_DETAIL_MESSAGES.notPlayableHint}
								</p>
							)}

							{isAuthenticated && (
								<Button
									type="button"
									variant="outline"
									disabled={toggleSavedMutation.isPending}
									onClick={() => toggleSavedMutation.mutate(quiz.id)}
								>
									<Bookmark
										className={cn('mr-1.5 h-4 w-4', isSaved && 'fill-current')}
										aria-hidden="true"
									/>
									{isSaved
										? QUIZ_DETAIL_MESSAGES.savedButton
										: QUIZ_DETAIL_MESSAGES.saveButton}
								</Button>
							)}

							{isOwner && (
								<Button
									type="button"
									variant="ghost"
									onClick={() => navigate(APP_ROUTES.quizEdit(quiz.id))}
								>
									<Pencil className="mr-1.5 h-4 w-4" aria-hidden="true" />
									{QUIZ_DETAIL_MESSAGES.editQuizButton}
								</Button>
							)}
						</div>
					</div>
				</CardContent>
			</Card>

			<Card className="gap-2">
				<CardHeader className="px-4 sm:px-6">
					<h2 className="text-lg font-semibold text-text-primary">
						{QUIZ_DETAIL_MESSAGES.questionsPreviewTitle}
					</h2>
				</CardHeader>
				<CardContent className="px-4 sm:px-6">
					<ol className="divide-y divide-border-default">
						{quiz.questions.map((q, index) => (
							<li
								key={q.id}
								className="grid grid-cols-[minmax(0,1fr)_auto] items-baseline gap-3 py-2.5 text-sm"
							>
								<div className="min-w-0 space-y-2">
									<QuestionContent question={q} number={index + 1} />
									<QuestionMedia question={q} />
								</div>
								<span className="whitespace-nowrap text-text-secondary tabular-nums">
									{QUIZ_DETAIL_MESSAGES.pointsLabel(q.points)}
								</span>
							</li>
						))}
					</ol>
				</CardContent>
			</Card>

			<QuizLeaderboardContainer quizId={quiz.id} />
			<QuizReviewsContainer quizId={quiz.id} canReview={!isOwner} />
		</div>
	);
}

export default QuizDetailContainer;
