import { localize } from '@/lib/language';
import { SessionStatus } from '../views/session-status.view';
import { QuestionRates } from '../views/question-rates.view';
import { questionRate } from '../utils/question-rate.utility';

import { isApiError } from '@/shared/api/api-error';
import { Link, Navigate, useParams } from 'react-router-dom';
import { APP_ROUTES } from '@/config/app-routes';
import { cn } from '@/lib/cn';
import { formatDateTime } from '@/lib/format';
import { parseEntityId } from '@/lib/entity-id';
import { CheckCircle2, XCircle, Clock } from '@/shared/icons';
import { Badge } from '@/shared/ui/badge';
import { Button } from '@/shared/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/shared/ui/card';
import { LoadError } from '@/shared/ui/load-error';
import { PageLoader } from '@/shared/ui/page-loader';
import { Progress } from '@/shared/ui/progress';

import { QUIZ_SESSIONS_MESSAGES } from '../configurations/messages.const';
import { useSessionReport, useSessionResults } from '../hooks/quiz-sessions.queries';
import { FinalStandingsView } from '../views/final-standings.view';

export function SessionReportContainer() {
	const { sessionId: rawId } = useParams<{ sessionId: string }>();
	const sessionId = parseEntityId(rawId);
	const reportQuery = useSessionReport(sessionId);
	// Standings are a separate read; the report stays usable when it fails.
	const resultsQuery = useSessionResults(sessionId, reportQuery.isSuccess);

	if (isApiError(reportQuery.error) && reportQuery.error.status === 403) {
		return <Navigate replace to={APP_ROUTES.forbidden} />;
	}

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

	const totals = report.questions.reduce(
		(stats, q) => ({
			correct: stats.correct + q.correctCount,
			attempts: stats.attempts + questionRate(q).total,
		}),
		{ correct: 0, attempts: 0 },
	);
	const heldAt = formatDateTime(report.startedAt ?? report.completedAt);

	return (
		<div className="mx-auto max-w-[1136px] space-y-5 px-4 pb-10 sm:px-6">
			<header className="flex flex-wrap items-center gap-3 border-b border-border-default bg-surface py-4">
				<Button asChild variant="outline">
					<Link to={APP_ROUTES.library + '?tab=sessions'}>
						{QUIZ_SESSIONS_MESSAGES.report.backToLibrary}
					</Link>
				</Button>
				<div className="min-w-0 flex-1 basis-52">
					<h1 className="type-h3">{QUIZ_SESSIONS_MESSAGES.report.title}</h1>
					<p className="text-sm wrap-anywhere text-text-secondary">
						{report.quizTitle}
						{heldAt && ' · ' + QUIZ_SESSIONS_MESSAGES.report.heldAt(heldAt)}
					</p>
				</div>
				<Button asChild>
					<Link to={APP_ROUTES.hostPicker}>
						{localize('New session', 'Mở phiên mới')}
					</Link>
				</Button>
			</header>
			<div className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-4">
				<Card className="border-border-default bg-surface py-0">
					<CardContent className="p-4">
						<div className="text-xs text-text-muted">
							{QUIZ_SESSIONS_MESSAGES.report.totalParticipants}
						</div>
						<div className="mt-1 font-display type-h1 tabular-nums text-text-primary">
							{report.totalParticipants}
						</div>
					</CardContent>
				</Card>

				<Card className="min-w-0 border-border-default bg-surface py-0">
					<CardContent className="p-4">
						<div className="text-xs text-text-muted">
							{localize('Overall accuracy', 'Tỷ lệ đúng chung')}
						</div>
						<div className="mt-1 font-display type-h1 tabular-nums text-success-foreground">
							{totals.attempts
								? Math.round((100 * totals.correct) / totals.attempts) + '%'
								: '—'}
						</div>
					</CardContent>
				</Card>
				<Card className="min-w-0 border-border-default bg-surface py-0">
					<CardContent className="p-4">
						<div className="text-xs text-text-muted">
							{QUIZ_SESSIONS_MESSAGES.report.questionsOpened}
						</div>
						<div className="mt-1 font-display type-h1 tabular-nums text-text-primary">
							{report.openedQuestionCount} / {report.totalQuestionCount}
						</div>
					</CardContent>
				</Card>
				<Card className="border-border-default bg-surface py-0">
					<CardContent className="p-4">
						<div className="text-xs text-text-muted">
							{QUIZ_SESSIONS_MESSAGES.report.statusLabel}
						</div>
						<div className="mt-2">
							<SessionStatus status={report.status} />
						</div>
					</CardContent>
				</Card>
			</div>

			{resultsQuery.data && (
				<FinalStandingsView participants={resultsQuery.data.participants} />
			)}
			<QuestionRates questions={report.questions} />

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
