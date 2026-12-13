import { PageHeader } from '@/shared/ui/page-header';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { APP_ROUTES } from '@/config/app-routes';
import { cn } from '@/lib/cn';
import { parseEntityId } from '@/lib/entity-id';
import { formatDuration } from '@/lib/format';
import { RotateCcw, Trophy } from '@/shared/icons';
import { Alert, AlertDescription, AlertTitle } from '@/shared/ui/alert';
import { Badge } from '@/shared/ui/badge';
import { Button } from '@/shared/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/shared/ui/card';
import { LoadError } from '@/shared/ui/load-error';
import { PageLoader } from '@/shared/ui/page-loader';
import {
	ADMIN_MESSAGES,
	QUIZ_RESULTS_MESSAGES,
	QUIZZES_BROWSE_MESSAGES,
} from '../configurations/messages.const';
import { readPage } from '../models/admin';
import { useResultById } from '../hooks/quizzes.queries';
import { ResultQuestionReviewView } from '../views/result-question-review.view';

export function QuizResultsContainer({ admin = false }: { admin?: boolean } = {}) {
	const { quizId: rawQuizId, resultId: rawResultId } = useParams<{
		quizId: string;
		resultId: string;
	}>();
	const navigate = useNavigate();
	const [params] = useSearchParams();
	const back = APP_ROUTES.adminResults + '?page=' + readPage(params);
	const resultId = parseEntityId(rawResultId);

	const resultQuery = useResultById(resultId);

	if (!resultId) {
		return (
			<div className="page-reading">
				<LoadError
					mode="page"
					title={QUIZ_RESULTS_MESSAGES.notFoundTitle}
					message={QUIZ_RESULTS_MESSAGES.notFoundMessage}
				/>
			</div>
		);
	}

	if (resultQuery.isLoading) {
		return <PageLoader />;
	}

	const result = resultQuery.data;
	if (resultQuery.isError || !result || result.id !== resultId) {
		return (
			<div className="page-reading">
				<LoadError
					mode="page"
					title={QUIZ_RESULTS_MESSAGES.notFoundTitle}
					message={QUIZ_RESULTS_MESSAGES.notFoundMessage}
					onRetry={() => void resultQuery.refetch()}
				/>
			</div>
		);
	}

	const quizId = result.quiz.id || rawQuizId || '';
	const answersByQuestion = new Map(result.resultAnswers.map((ra) => [ra.questionId, ra]));
	// An exam that has not released its answers also withholds its totals.
	const totalsHidden = result.answersRevealed !== true;

	return (
		<div className="page-reading space-y-6">
			<PageHeader
				title={result.quiz.title}
				breadcrumbs={[
					admin
						? { label: ADMIN_MESSAGES.results, to: back }
						: {
								label: QUIZZES_BROWSE_MESSAGES.breadcrumbQuizzes,
								to: APP_ROUTES.quizzes,
							},
					{ label: result.quiz.title },
				]}
			/>
			{admin && (
				<p>
					{ADMIN_MESSAGES.attempt} #{result.id} · {ADMIN_MESSAGES.student} {result.userId}
				</p>
			)}
			<Card className="border-border-default bg-surface">
				<CardContent className="flex flex-col items-center gap-4 p-6 text-center">
					<div
						className={cn(
							'flex h-14 w-14 items-center justify-center rounded-full',
							totalsHidden
								? 'bg-surface-muted text-text-secondary'
								: result.isPassed
									? 'bg-success-subtle text-success-foreground'
									: 'bg-danger-subtle text-danger-foreground',
						)}
					>
						<Trophy className="h-7 w-7" aria-hidden="true" />
					</div>

					{!totalsHidden && (
						<Badge
							className={
								result.isPassed
									? 'bg-success-subtle text-success-foreground hover:bg-success-subtle'
									: 'bg-danger-subtle text-danger-foreground hover:bg-danger-subtle'
							}
						>
							{result.isPassed
								? QUIZ_RESULTS_MESSAGES.passedBadge
								: QUIZ_RESULTS_MESSAGES.failedBadge}
						</Badge>
					)}

					<div className="flex flex-wrap items-center justify-center gap-4 text-sm">
						{!totalsHidden && (
							<span className="text-lg font-bold text-brand">
								{QUIZ_RESULTS_MESSAGES.scoreSummary(result.score, result.maxScore)}{' '}
								({QUIZ_RESULTS_MESSAGES.passRate(result.passRate)})
							</span>
						)}
						<span className="text-text-secondary">
							{QUIZ_RESULTS_MESSAGES.timeTakenLabel(formatDuration(result.timeTaken))}
						</span>
					</div>

					<div className="flex flex-wrap justify-center gap-3 text-xs">
						{!totalsHidden && (
							<>
								<Badge variant="secondary">
									{QUIZ_RESULTS_MESSAGES.correctCount(result.correctAnswersCount)}
								</Badge>
								<Badge variant="secondary">
									{QUIZ_RESULTS_MESSAGES.incorrectCount(
										result.incorrectAnswersCount,
									)}
								</Badge>
							</>
						)}
						{!totalsHidden && (
							<Badge variant="secondary">
								{QUIZ_RESULTS_MESSAGES.unansweredCount(result.unansweredCount)}
							</Badge>
						)}
					</div>

					<div className="flex flex-wrap justify-center gap-3 pt-2">
						{admin ? (
							<Button asChild variant="outline">
								<Link to={back}>{ADMIN_MESSAGES.back}</Link>
							</Button>
						) : result.assignmentId ? (
							<Button asChild>
								<Link to={APP_ROUTES.assignment(result.assignmentId)}>
									{QUIZ_RESULTS_MESSAGES.backToAssignment}
								</Link>
							</Button>
						) : (
							<>
								<Button
									type="button"
									onClick={() => navigate(APP_ROUTES.quizTake(quizId))}
									className="bg-brand text-brand-foreground hover:bg-brand-hover"
								>
									<RotateCcw className="mr-1.5 h-4 w-4" aria-hidden="true" />
									{QUIZ_RESULTS_MESSAGES.retakeButton}
								</Button>
								<Button asChild variant="outline">
									<Link to={APP_ROUTES.quizDetail(quizId)}>
										{QUIZ_RESULTS_MESSAGES.backToQuizButton}
									</Link>
								</Button>
							</>
						)}
					</div>
				</CardContent>
			</Card>

			<Card className="border-border-default bg-surface">
				<CardHeader>
					<CardTitle className="text-lg text-text-primary">
						{QUIZ_RESULTS_MESSAGES.reviewTitle}
					</CardTitle>
				</CardHeader>
				<CardContent className="space-y-4">
					{totalsHidden ? (
						<Alert>
							<AlertTitle>{QUIZ_RESULTS_MESSAGES.answersHiddenTitle}</AlertTitle>
							<AlertDescription>
								{QUIZ_RESULTS_MESSAGES.answersHiddenMessage}
							</AlertDescription>
						</Alert>
					) : (
						result.quiz.questions.map((question, idx) => (
							<ResultQuestionReviewView
								key={question.id}
								index={idx}
								question={question}
								resultAnswer={answersByQuestion.get(question.id)}
							/>
						))
					)}
				</CardContent>
			</Card>
		</div>
	);
}

export default QuizResultsContainer;
