import { Link, useNavigate, useParams } from 'react-router-dom';
import { APP_ROUTES } from '@/config/app-routes';
import { cn } from '@/lib/cn';
import { parseEntityId } from '@/lib/entity-id';
import { formatDuration } from '@/lib/format';
import { CheckCircle2, RotateCcw, Trophy, XCircle } from '@/shared/icons';
import { Badge } from '@/shared/ui/badge';
import { Button } from '@/shared/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/shared/ui/card';
import { LoadError } from '@/shared/ui/load-error';
import { PageLoader } from '@/shared/ui/page-loader';
import { QUIZ_RESULTS_MESSAGES } from '../configurations/messages.const';
import { useResultById } from '../hooks/quizzes.queries';

export function QuizResultsContainer() {
	const { quizSlug = '', resultId: rawResultId } = useParams<{
		quizSlug: string;
		resultId: string;
	}>();
	const navigate = useNavigate();
	const resultId = parseEntityId(rawResultId);

	const resultQuery = useResultById(resultId);

	if (!resultId) {
		return (
			<div className="container mx-auto max-w-4xl p-4">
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
	if (resultQuery.isError || !result) {
		return (
			<div className="container mx-auto max-w-4xl p-4">
				<LoadError
					mode="page"
					title={QUIZ_RESULTS_MESSAGES.notFoundTitle}
					message={QUIZ_RESULTS_MESSAGES.notFoundMessage}
					onRetry={() => void resultQuery.refetch()}
				/>
			</div>
		);
	}

	const slug = result.quiz.slug || quizSlug;
	const selectedMap = new Map(
		result.resultAnswers.map((ra) => [ra.questionId, ra.answerId]),
	);

	return (
		<div className="container mx-auto max-w-4xl space-y-6 p-4">
			<Card className="border-border-default bg-surface">
				<CardContent className="flex flex-col items-center gap-4 p-6 text-center">
					<div
						className={cn(
							'flex h-14 w-14 items-center justify-center rounded-full',
							result.isPassed
								? 'bg-success-subtle text-success-foreground'
								: 'bg-danger-subtle text-danger-foreground',
						)}
					>
						<Trophy className="h-7 w-7" aria-hidden="true" />
					</div>

					<div className="space-y-1">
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
						<h1 className="text-2xl font-bold text-text-primary">
							{result.quiz.title}
						</h1>
					</div>

					<div className="flex flex-wrap items-center justify-center gap-4 text-sm">
						<span className="text-lg font-bold text-brand">
							{QUIZ_RESULTS_MESSAGES.scoreSummary(result.score, result.maxScore)} (
							{QUIZ_RESULTS_MESSAGES.passRate(result.passRate)})
						</span>
						<span className="text-text-secondary">
							{QUIZ_RESULTS_MESSAGES.timeTakenLabel(
								formatDuration(result.timeTaken),
							)}
						</span>
					</div>

					<div className="flex flex-wrap justify-center gap-3 text-xs">
						<Badge variant="secondary">
							{QUIZ_RESULTS_MESSAGES.correctCount(result.correctAnswersCount)}
						</Badge>
						<Badge variant="secondary">
							{QUIZ_RESULTS_MESSAGES.incorrectCount(result.incorrectAnswersCount)}
						</Badge>
						<Badge variant="secondary">
							{QUIZ_RESULTS_MESSAGES.unansweredCount(result.unansweredCount)}
						</Badge>
					</div>

					<div className="flex flex-wrap justify-center gap-3 pt-2">
						<Button
							type="button"
							onClick={() => navigate(APP_ROUTES.quizTake(slug))}
							className="bg-brand text-brand-foreground hover:bg-brand-hover"
						>
							<RotateCcw className="mr-1.5 h-4 w-4" aria-hidden="true" />
							{QUIZ_RESULTS_MESSAGES.retakeButton}
						</Button>
						<Button asChild variant="outline">
							<Link to={APP_ROUTES.quizDetail(slug)}>
								{QUIZ_RESULTS_MESSAGES.backToQuizButton}
							</Link>
						</Button>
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
					{result.quiz.questions.map((question, idx) => {
						const chosenId = selectedMap.get(question.id);
						return (
							<div
								key={question.id}
								className="space-y-2 rounded-lg border border-border-subtle p-4"
							>
								<h3 className="font-medium text-text-primary">
									{idx + 1}. {question.text}
								</h3>
								<div className="space-y-1.5">
									{question.answers.map((answer) => {
										const isChosen = chosenId === answer.id;
										return (
											<div
												key={answer.id}
												className={cn(
													'flex items-center justify-between rounded-md border px-3 py-2 text-sm',
													answer.isCorrect
														? 'border-success bg-success-subtle text-success-foreground'
														: isChosen
															? 'border-danger bg-danger-subtle text-danger-foreground'
															: 'border-border-subtle bg-surface text-text-secondary',
												)}
											>
												<span className="flex items-center gap-2">
													{answer.isCorrect ? (
														<CheckCircle2
															className="h-4 w-4 shrink-0"
															aria-hidden="true"
														/>
													) : isChosen ? (
														<XCircle
															className="h-4 w-4 shrink-0"
															aria-hidden="true"
														/>
													) : null}
													<span>{answer.text}</span>
												</span>
												<span className="text-xs font-medium">
													{isChosen
														? QUIZ_RESULTS_MESSAGES.yourAnswerTag
														: answer.isCorrect
															? QUIZ_RESULTS_MESSAGES.correctAnswerTag
															: ''}
												</span>
											</div>
										);
									})}
								</div>
								{question.explanation && (
									<p className="text-xs text-text-muted">
										{question.explanation}
									</p>
								)}
							</div>
						);
					})}
				</CardContent>
			</Card>
		</div>
	);
}

export default QuizResultsContainer;
