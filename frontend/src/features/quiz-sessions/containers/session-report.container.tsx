import { SessionStatus } from '../views/session-status.view';
import { QuestionRates } from '../views/question-rates.view';
import { questionRate } from '../utils/question-rate.utility';
import { UI_MESSAGES } from '@/shared/ui/ui-messages.const';
import { Link, useParams } from 'react-router-dom';
import { APP_ROUTES } from '@/config/app-routes';
import { cn } from '@/lib/cn';
import { formatDateTime } from '@/lib/format';
import { parseEntityId } from '@/lib/entity-id';
import { BarChart3, CheckCircle2, XCircle, Clock } from '@/shared/icons';
import { Badge } from '@/shared/ui/badge';
import { Button } from '@/shared/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/shared/ui/card';
import { LoadError } from '@/shared/ui/load-error';
import { PageLoader } from '@/shared/ui/page-loader';
import { Progress } from '@/shared/ui/progress';
import { PageHeader } from '@/shared/ui/page-header';
import { QUIZ_SESSIONS_MESSAGES } from '../configurations/messages.const';
import { useSessionReport, useSessionResults } from '../hooks/quiz-sessions.queries';
import { FinalStandingsView } from '../views/final-standings.view';

export function SessionReportContainer() {
	const { sessionId: rawId } = useParams<{ sessionId: string }>();
	const sessionId = parseEntityId(rawId);
	const reportQuery = useSessionReport(sessionId);
	// Standings are a separate read; the report stays usable when it fails.
	const resultsQuery = useSessionResults(sessionId, Boolean(sessionId));

	if (!sessionId) {
		return (
			<div className="page-data">
				<LoadError
					mode="page"
					title={QUIZ_SESSIONS_MESSAGES.report.loadErrorTitle}
					message={QUIZ_SESSIONS_MESSAGES.report.loadErrorMessage}
				/>
			</div>
		);
	}

	if (reportQuery.isLoading) {
		return <PageLoader />;
	}

	const report = reportQuery.data;
	if (reportQuery.isError || !report) {
		return (
			<div className="page-data">
				<LoadError
					mode="page"
					title={QUIZ_SESSIONS_MESSAGES.report.loadErrorTitle}
					message={QUIZ_SESSIONS_MESSAGES.report.loadErrorMessage}
					onRetry={() => void reportQuery.refetch()}
				/>
			</div>
		);
	}

	const heldAt = formatDateTime(report.startedAt ?? report.completedAt);

	return (
		<div className="page-data space-y-6">
			<PageHeader
				title={QUIZ_SESSIONS_MESSAGES.report.title}
				breadcrumbs={[
					{ label: UI_MESSAGES.breadcrumb.library, to: APP_ROUTES.library },
					{
						label: UI_MESSAGES.breadcrumb.sessions,
						to: APP_ROUTES.library + '?tab=sessions',
					},
					{ label: QUIZ_SESSIONS_MESSAGES.report.title },
				]}
				subtitle={
					heldAt
						? `${report.quizTitle} · ${QUIZ_SESSIONS_MESSAGES.report.heldAt(heldAt)}`
						: report.quizTitle
				}
				icon={<BarChart3 className="h-6 w-6 shrink-0 text-brand" aria-hidden="true" />}
				actions={
					<Button asChild variant="outline">
						<Link to={`${APP_ROUTES.library}?tab=sessions`}>
							{QUIZ_SESSIONS_MESSAGES.report.backToLibrary}
						</Link>
					</Button>
				}
			/>

			<div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
				<Card className="border-border-default bg-surface">
					<CardContent className="p-4">
						<div className="text-xs text-text-muted">
							{QUIZ_SESSIONS_MESSAGES.report.totalParticipants}
						</div>
						<div className="mt-1 text-2xl font-bold text-text-primary">
							{report.totalParticipants}
						</div>
					</CardContent>
				</Card>

				<Card className="border-border-default bg-surface">
					<CardContent className="p-4">
						<div className="text-xs text-text-muted">
							{QUIZ_SESSIONS_MESSAGES.report.questionsOpened}
						</div>
						<div className="mt-1 text-2xl font-bold text-text-primary">
							{report.openedQuestionCount} / {report.totalQuestionCount}
						</div>
					</CardContent>
				</Card>
				<Card className="border-border-default bg-surface">
					<CardContent className="p-4">
						<div className="text-xs text-text-muted">
							{QUIZ_SESSIONS_MESSAGES.report.statusLabel}
						</div>
						<div className="mt-1">
							<SessionStatus status={report.status} />
						</div>
					</CardContent>
				</Card>
			</div>

			<QuestionRates questions={report.questions} />
			{resultsQuery.data && (
				<FinalStandingsView participants={resultsQuery.data.participants} />
			)}

			<div className="space-y-4">
				{report.questions.map((q) => {
					const totalResponses = questionRate(q).total;
					return (
						<Card
							id={'question-' + q.questionId}
							tabIndex={-1}
							key={q.questionId}
							className="scroll-mt-20 border-border-default bg-surface"
						>
							<CardHeader className="pb-3">
								<div className="flex flex-wrap items-start justify-between gap-2">
									<CardTitle className="text-base text-text-primary">
										{q.index + 1}. {q.text}
									</CardTitle>
									<div className="flex flex-wrap gap-2 text-xs tabular-nums">
										<Badge variant="secondary">
											<CheckCircle2
												aria-hidden="true"
												className="size-4 text-success-foreground"
											/>
											{QUIZ_SESSIONS_MESSAGES.report.correctLabel(
												q.correctCount,
											)}
										</Badge>
										<Badge variant="secondary">
											<XCircle
												aria-hidden="true"
												className="size-4 text-danger-foreground"
											/>
											{QUIZ_SESSIONS_MESSAGES.report.incorrectLabel(
												q.incorrectCount,
											)}
										</Badge>
										<Badge variant="secondary">
											<Clock aria-hidden="true" className="size-4" />
											{QUIZ_SESSIONS_MESSAGES.report.unansweredLabel(
												q.unansweredCount,
											)}
										</Badge>
									</div>
								</div>
							</CardHeader>

							<CardContent className="space-y-3">
								{!q.hasAnswerBreakdown && (
									<p className="text-xs text-text-muted">
										{QUIZ_SESSIONS_MESSAGES.report.noBreakdown}
									</p>
								)}
								{/* Without a breakdown the rows carry no counts: list a fill-in-the-blank's
								    accepted answers instead of bars that would all read 0%. */}
								{!q.hasAnswerBreakdown &&
									q.questionType === 'FillInTheBlank' &&
									q.answers.length > 0 && (
										<p className="text-sm text-text-secondary">
											{QUIZ_SESSIONS_MESSAGES.report.acceptedAnswers(
												q.answers.map((ans) => ans.text).join(', '),
											)}
										</p>
									)}
								{q.hasAnswerBreakdown &&
									q.answers.map((ans) => {
										const pct =
											totalResponses > 0
												? Math.round(
														(ans.selectionCount / totalResponses) * 100,
													)
												: 0;
										return (
											<div key={ans.answerId} className="space-y-1">
												<div className="flex items-center justify-between text-xs">
													<span
														className={cn(
															'flex items-center gap-1.5',
															ans.isCorrect
																? 'font-semibold text-success-foreground'
																: 'text-text-secondary',
														)}
													>
														{ans.isCorrect && (
															<CheckCircle2
																className="h-3.5 w-3.5"
																aria-hidden="true"
															/>
														)}
														{ans.text}
													</span>
													<span className="text-text-muted">
														{ans.selectionCount} ({pct}%)
													</span>
												</div>
												<Progress
													value={pct}
													variant={ans.isCorrect ? 'success' : 'neutral'}
													label={ans.text}
												/>
											</div>
										);
									})}

								{q.mostCommonWrongAnswer && (
									<p className="text-xs text-text-muted">
										{QUIZ_SESSIONS_MESSAGES.report.commonWrongAnswer(
											q.mostCommonWrongAnswer.text,
											q.mostCommonWrongAnswer.selectionCount,
										)}
									</p>
								)}
							</CardContent>
						</Card>
					);
				})}
			</div>
		</div>
	);
}

export default SessionReportContainer;
