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
import { Badge } from '@/shared/ui/badge';
import {
	Breadcrumb,
	BreadcrumbItem,
	BreadcrumbLink,
	BreadcrumbList,
	BreadcrumbPage,
	BreadcrumbSeparator,
} from '@/shared/ui/breadcrumb';
import { Button } from '@/shared/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/shared/ui/card';
import { LoadError } from '@/shared/ui/load-error';
import { PageLoader } from '@/shared/ui/page-loader';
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

			<Card className="overflow-hidden border-border-default bg-surface">
				<CardContent className="grid gap-6 p-6 md:grid-cols-[280px_1fr]">
					<div className="overflow-hidden rounded-lg bg-brand-subtle">
						{quiz.thumbnail ? (
							<img
								src={quiz.thumbnail}
								alt={quiz.title}
								className="h-48 w-full object-cover md:h-full"
							/>
						) : (
							<div className="flex h-48 w-full items-center justify-center text-brand md:h-full">
								<BookOpen className="h-14 w-14" aria-hidden="true" />
							</div>
						)}
					</div>

					<div className="flex flex-col justify-between gap-5">
						<div className="space-y-3">
							<div className="flex flex-wrap items-center gap-2">
								{statusLabel && (
									<Badge className="bg-warning-subtle text-warning-foreground hover:bg-warning-subtle">
										{statusLabel}
									</Badge>
								)}
								<Badge variant="secondary">{quiz.subjectName}</Badge>
								{quiz.primaryTopicName && (
									<Badge variant="outline">{quiz.primaryTopicName}</Badge>
								)}
								<Badge variant="outline">{quiz.difficulty}</Badge>
								{quiz.rating > 0 && (
									<Badge className="gap-1 bg-warning-subtle text-warning-foreground hover:bg-warning-subtle">
										<Star
											className="h-3.5 w-3.5 fill-current"
											aria-hidden="true"
										/>
										{quiz.rating.toFixed(1)}
									</Badge>
								)}
							</div>

							<h1 className="text-2xl font-bold text-text-primary">{quiz.title}</h1>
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

			<Card className="border-border-default bg-surface">
				<CardHeader>
					<CardTitle className="text-lg text-text-primary">
						{QUIZ_DETAIL_MESSAGES.questionsPreviewTitle}
					</CardTitle>
				</CardHeader>
				<CardContent className="space-y-2">
					{quiz.questions.map((q, index) => (
						<div
							key={q.id}
							className="flex items-center justify-between rounded-md border border-border-subtle px-3 py-2 text-sm"
						>
							<div className="min-w-0 flex-1 space-y-2">
								<QuestionContent question={q} number={index + 1} />
								<QuestionMedia question={q} />
							</div>
							<Badge variant="secondary" className="shrink-0 text-xs">
								{q.points} pts
							</Badge>
						</div>
					))}
				</CardContent>
			</Card>

			<QuizLeaderboardContainer quizId={quiz.id} />
			<QuizReviewsContainer quizId={quiz.id} canReview={!isOwner} />
		</div>
	);
}

export default QuizDetailContainer;
