import { AiChatPanel } from '@/features/ai-chat';
import { activePersona } from '@/shared/auth/permissions';
import { useState } from 'react';
import { localize as examText } from '@/lib/language';
import { useSession } from '@/shared/auth/use-session';
import { missedQuestions } from '../utils/retry.utility';
import { useMyResults } from '@/features/library';
import { formatPoints, formatDateTime, formatDuration } from '@/lib/format';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { APP_ROUTES } from '@/config/app-routes';
import { parseEntityId } from '@/lib/entity-id';
import { RotateCcw, Sparkles } from '@/shared/icons';
import { Alert, AlertDescription, AlertTitle } from '@/shared/ui/alert';
import { Button } from '@/shared/ui/button';
import { Card, CardContent, CardHeader } from '@/shared/ui/card';
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogHeader,
	DialogTitle,
} from '@/shared/ui/dialog';
import { LoadError } from '@/shared/ui/load-error';
import { PageLoader } from '@/shared/ui/page-loader';
import { ADMIN_MESSAGES, QUIZ_RESULTS_MESSAGES } from '../configurations/messages.const';
import { useResultById } from '../hooks/quizzes.queries';
import { ResultBandView } from '../views/result-band.view';
import { ResultQuestionReviewView } from '../views/result-question-review.view';

export function QuizResultsContainer({
	admin = false,
	embedded = false,
}: { admin?: boolean; embedded?: boolean } = {}) {
	const { quizId: rawQuizId, resultId: rawResultId } = useParams<{
		quizId: string;
		resultId: string;
	}>();
	const navigate = useNavigate();
	const { user } = useSession();
	const [params] = useSearchParams();
	const back = APP_ROUTES.adminResults + (params.size ? '?' + params.toString() : '');
	const resultId = parseEntityId(rawResultId);

	const [filter, setFilter] = useState<{ id: number; rank: number }>();
	const [prioritizedId, setPrioritizedId] = useState<number | null>(null);
	const [questionIndex, setQuestionIndex] = useState<number>();
	const [tutorOpen, setTutorOpen] = useState(false);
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

	const studentName = admin
		? ADMIN_MESSAGES.studentName(result.userId, result.studentDisplayName)
		: undefined;
	const learner = !admin && user?.id === result.userId && activePersona(user) === 'Student';
	const missed = learner ? missedQuestions(result, user?.id).length : 0;
	const quizId = result.quiz.id || rawQuizId || '';
	const answersByQuestion = new Map(result.resultAnswers.map((ra) => [ra.questionId, ra]));
	// An exam that has not released its answers also withholds its totals.
	const totalsHidden = result.answersRevealed !== true;
	const rankFilter = filter?.id === result.id ? filter.rank : -1;
	const prioritize = prioritizedId === result.id;
	const review = totalsHidden
		? []
		: result.quiz.questions
				.map((question, index) => {
					const answer = answersByQuestion.get(question.id);
					return {
						question,
						index,
						answer,
						rank: answer?.isCorrect ? 2 : answer ? 0 : 1,
					};
				})
				.sort((a, b) => (prioritize ? a.rank - b.rank : 0) || a.index - b.index);

	if (admin && !embedded) {
		const auto = examText('Automatically graded', 'Tự động chấm');
		return (
			<section className="space-y-5 pb-8">
				<header className="sticky top-0 z-30 -mx-4 border-b border-border-control bg-surface sm:-mx-6">
					<div className="mx-auto flex min-h-16 max-w-[960px] items-center justify-between gap-3 px-4 sm:px-6">
						<Link
							to={back}
							className="rounded-control border border-border-control px-3 py-2 font-semibold"
						>
							←{' '}
							<span className="max-lg:sr-only">
								{examText('Manage results', 'Quản trị kết quả')}
							</span>
						</Link>
						<h1 className="flex-1 font-bold lg:sr-only">
							<span className="sm:hidden">ResultId</span>
							<span className="max-sm:hidden">
								{examText('Result details', 'Chi tiết kết quả')}
							</span>{' '}
							#{result.id}
						</h1>
						<span className="text-sm font-semibold text-brand-strong sm:rounded-full sm:bg-brand-subtle sm:px-3 sm:py-1">
							<span className="sm:max-lg:hidden">Admin</span>
							<span className="hidden lg:inline"> · </span>
							<span className="max-sm:hidden">{auto}</span>
						</span>
					</div>
				</header>
				<div className="mx-auto max-w-[960px] space-y-5">
					<div className="grid items-center gap-2 rounded-container border bg-surface p-5 text-center sm:grid-cols-[1fr_auto] sm:text-left">
						<h2 className="text-lg font-bold">
							{studentName}
							<span className="max-lg:hidden"> — {result.quiz.title}</span>
						</h2>
						{!totalsHidden || result.scoreOnly ? (
							<strong
								className={
									'font-mono text-4xl tabular-nums sm:col-start-2 sm:row-span-2 sm:row-start-1 ' +
									(result.isPassed
										? 'text-success-foreground'
										: 'text-danger-foreground')
								}
							>
								{result.score.toFixed(1)}
								<span className="max-sm:hidden">
									{' '}
									/ {formatPoints(result.maxScore)}
								</span>
							</strong>
						) : (
							<span className="rounded-full bg-surface-subtle px-3 py-1 text-sm font-medium text-text-secondary sm:col-start-2 sm:row-span-2 sm:row-start-1">
								{ADMIN_MESSAGES.hidden}
							</span>
						)}
						<p className="font-mono text-sm tabular-nums text-text-secondary">
							<span className="max-lg:hidden">ResultId #{result.id} · </span>
							<span className="max-sm:hidden">Source: </span>
							{result.source} · <span className="sm:hidden">{auto}</span>
							<span className="max-sm:hidden">
								TimeTaken: {formatDuration(result.timeTaken)}
							</span>
						</p>
					</div>
					{result.scoreOnly ? (
						<p
							role="status"
							className="rounded-container border border-brand-default/25 bg-brand-subtle p-5 text-sm text-brand-on-subtle"
						>
							{examText(
								'Only the total score is shown for this attempt.',
								'Lượt làm này chỉ hiển thị tổng điểm.',
							)}
						</p>
					) : totalsHidden ? (
						<p
							role="status"
							className="rounded-container border border-attention-default/30 bg-warning-subtle p-5 text-sm text-warning-foreground"
						>
							{ADMIN_MESSAGES.hidden}
						</p>
					) : (
						review.map(({ question, index, answer }) => (
							<ResultQuestionReviewView
								key={question.id}
								studentName={studentName}
								adminView
								index={index}
								question={question}
								resultAnswer={answer}
							/>
						))
					)}
				</div>
			</section>
		);
	}
	return (
		<div
			className={
				embedded
					? 'space-y-4'
					: admin
						? 'mx-auto max-w-[960px] space-y-5'
						: 'mx-auto max-w-5xl space-y-6'
			}
		>
			<section className={embedded ? 'space-y-4' : 'space-y-5'}>
				{admin && !embedded ? (
					<header className="flex flex-wrap items-center justify-between gap-3">
						<Button asChild variant="outline">
							<Link to={back}>← {ADMIN_MESSAGES.back}</Link>
						</Button>
						<h1 className="type-h3">
							{ADMIN_MESSAGES.attempt} #{result.id}
						</h1>
					</header>
				) : (
					!embedded && (
						<header className="flex items-center gap-4 border-b bg-surface px-4 py-3 -mx-4 md:-mx-6 lg:-mx-10 lg:px-8">
							<Link to={APP_ROUTES.home} aria-label={examText('Back', 'Quay lại')}>
								←
							</Link>
							<h1 className="mr-auto font-bold">
								{examText('My results', 'Kết quả cá nhân')}
							</h1>
							{learner && !totalsHidden && (
								<Button
									type="button"
									variant="outline"
									size="sm"
									onClick={() => {
										setQuestionIndex(undefined);
										setTutorOpen(true);
									}}
								>
									<Sparkles aria-hidden="true" className="mr-1.5 h-4 w-4" />
									{examText('Ask AI Tutor', 'Hỏi gia sư AI')}
								</Button>
							)}
						</header>
					)
				)}
				{admin ? (
					<section className="flex flex-col items-center justify-between gap-4 rounded-container border border-border-default bg-surface p-5 text-center sm:flex-row sm:text-left">
						<div className="min-w-0 space-y-2">
							<h2 className="type-h3 wrap-anywhere">
								{studentName} · {result.quiz.title}
							</h2>
							<p className="font-mono text-sm tabular-nums text-text-secondary">
								{ADMIN_MESSAGES.sources[
									result.source as keyof typeof ADMIN_MESSAGES.sources
								] ?? result.source}{' '}
								· {formatDateTime(result.attemptedAt)} ·{' '}
								{formatDuration(result.timeTaken)}
							</p>
						</div>
						{!totalsHidden || result.scoreOnly ? (
							<strong
								className={
									'shrink-0 font-mono text-3xl font-bold tabular-nums ' +
									(result.isPassed
										? 'text-success-foreground'
										: 'text-brand-strong')
								}
							>
								{formatPoints(result.score)} / {formatPoints(result.maxScore)}
							</strong>
						) : (
							<span>{ADMIN_MESSAGES.hidden}</span>
						)}
					</section>
				) : (
					<div className="flex flex-col items-center justify-between gap-4 rounded-container border border-brand-border bg-surface p-5 sm:flex-row">
						<div className="min-w-0">
							{totalsHidden && <h2 className="type-h2">{result.quiz.title}</h2>}
							<ResultBandView result={result} />
						</div>
						{!embedded && (
							<div className="flex flex-wrap gap-2 sm:flex-col sm:shrink-0 max-sm:justify-center sm:max-w-56 [&_button]:whitespace-normal [&_a]:whitespace-normal [&_a]:h-auto [&_a]:min-h-10">
								{!learner ? null : result.assignmentId ? (
									<Button asChild>
										<Link to={APP_ROUTES.assignment(result.assignmentId)}>
											{QUIZ_RESULTS_MESSAGES.backToAssignment}
										</Link>
									</Button>
								) : (
									<>
										{missed > 0 && (
											<Button asChild>
												<Link
													to={
														APP_ROUTES.quizTake(quizId) +
														'?retryOfResultId=' +
														result.id
													}
												>
													{QUIZ_RESULTS_MESSAGES.retryMissed(missed)}
												</Link>
											</Button>
										)}
										{result.canRetake && (
											<Button
												type="button"
												onClick={() =>
													navigate(APP_ROUTES.quizTake(quizId))
												}
												variant={missed ? 'outline' : 'default'}
											>
												<RotateCcw
													className="mr-1.5 h-4 w-4"
													aria-hidden="true"
												/>
												{QUIZ_RESULTS_MESSAGES.retakeButton}
											</Button>
										)}
										<Button asChild variant="outline">
											<Link to={APP_ROUTES.quizDetail(quizId)}>
												{QUIZ_RESULTS_MESSAGES.backToQuizButton}
											</Link>
										</Button>
									</>
								)}
							</div>
						)}
					</div>
				)}
				<div className="flex flex-wrap gap-2">
					{learner && (
						<p role="status" className="sr-only">
							{examText('Submission received', 'Đã ghi nhận bài nộp')}
						</p>
					)}
					{result.retryOfResultId && (
						<div className="flex flex-wrap items-center gap-3">
							<span className="font-semibold">
								{QUIZ_RESULTS_MESSAGES.retrySource}
							</span>
							<Link
								className="text-brand underline"
								to={
									admin
										? APP_ROUTES.adminResult(result.retryOfResultId)
										: APP_ROUTES.quizResults(quizId, result.retryOfResultId)
								}
							>
								{QUIZ_RESULTS_MESSAGES.original}
							</Link>
						</div>
					)}

					{learner && !totalsHidden && (
						<Button asChild variant="outline">
							<a href="#answer-review">{examText('View answers', 'Xem đáp án')}</a>
						</Button>
					)}
					{learner && (
						<div className="flex flex-wrap items-center justify-between gap-3">
							{result.attemptLimit != null && result.attemptsUsed != null && (
								<span className="text-sm text-text-secondary">
									{examText('Attempts used', 'Số lượt đã dùng')} ·{' '}
									{result.attemptsUsed}
									{examText(' of ', ' trên ')}
									{result.attemptLimit}
								</span>
							)}
							<Button asChild variant="outline">
								{!totalsHidden &&
								!result.isPassed &&
								result.incorrectAnswersCount > 0 ? (
									<Link to={APP_ROUTES.learning + '#mistakes'}>
										{examText('Review mistakes', 'Ôn câu sai')}
									</Link>
								) : (
									<Link to={APP_ROUTES.quizzesAll}>
										{examText('Find another quiz', 'Tìm bài luyện tiếp')}
									</Link>
								)}
							</Button>
						</div>
					)}
				</div>
			</section>

			<Card
				id="answer-review"
				className="scroll-mt-20 gap-2 border-0 bg-transparent p-0 shadow-none"
			>
				<CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2 p-0">
					<h2 className="type-h2">{QUIZ_RESULTS_MESSAGES.reviewTitle}</h2>
					{learner && !totalsHidden && review.length > 1 && (
						<div className="flex flex-wrap gap-2">
							{[-1, 0, 1].map((rank) => (
								<Button
									type="button"
									size="sm"
									className="rounded-full"
									variant={rankFilter === rank ? 'secondary' : 'outline'}
									key={rank}
									aria-pressed={rankFilter === rank}
									onClick={() => setFilter({ id: result.id, rank })}
								>
									{rank === -1
										? examText('All', 'Tất cả')
										: rank === 0
											? examText('Incorrect', 'Câu sai')
											: examText('Skipped', 'Bỏ trống')}{' '}
									(
									{
										review.filter((row) => rank === -1 || row.rank === rank)
											.length
									}
									)
								</Button>
							))}
						</div>
					)}
				</CardHeader>
				<CardContent className="space-y-4 p-0">
					{totalsHidden ? (
						<Alert
							className={
								result.scoreOnly
									? 'border-brand-default/25 bg-brand-subtle text-brand-on-subtle'
									: 'border-attention-default/30 bg-warning-subtle text-warning-foreground'
							}
						>
							<AlertTitle>
								{result.scoreOnly
									? examText('Score only', 'Chỉ hiển thị điểm số')
									: QUIZ_RESULTS_MESSAGES.answersHiddenTitle}
							</AlertTitle>
							<AlertDescription>
								{result.scoreOnly
									? examText(
											'Detailed answers are not released for this attempt.',
											'Đáp án chi tiết chưa được công bố cho lượt làm này.',
										)
									: result.quiz.examSettings && !result.assignmentId
										? result.quiz.examSettings.answerRelease === 'never'
											? examText(
													'Answers are private.',
													'Đề này không công bố đáp án.',
												)
											: examText(
													'Review opens after the exam closes.',
													'Đáp án sẽ hiển thị sau khi đóng đề.',
												)
										: QUIZ_RESULTS_MESSAGES.answersHiddenMessage}
							</AlertDescription>
						</Alert>
					) : (
						<>
							{review.length > 1 && (
								<div className="flex flex-wrap items-center gap-2">
									<Button
										type="button"
										variant="outline"
										size="sm"
										aria-pressed={prioritize}
										onClick={() =>
											setPrioritizedId(prioritize ? null : result.id)
										}
									>
										{examText(
											'Prioritize questions to review',
											'Ưu tiên câu cần ôn',
										)}
									</Button>
									<span role="status" className="text-xs text-text-muted">
										{prioritize
											? QUIZ_RESULTS_MESSAGES.reviewOrderNote
											: result.attemptOrderKnown
												? examText('Attempt order', 'Thứ tự làm bài')
												: examText(
														'Quiz order. Attempt order unavailable.',
														'Thứ tự đề gốc. Không xác định được thứ tự lượt làm.',
													)}
									</span>
								</div>
							)}
							{review
								.filter((row) => rankFilter === -1 || rankFilter === row.rank)
								.map(({ question, index, answer }) => (
									<ResultQuestionReviewView
										key={question.id}
										index={index}
										onAsk={
											learner && !totalsHidden
												? () => {
														setQuestionIndex(index);
														setTutorOpen(true);
													}
												: undefined
										}
										studentName={studentName}
										question={question}
										resultAnswer={answer}
									/>
								))}
						</>
					)}
				</CardContent>
			</Card>
			{learner && !totalsHidden && !embedded && !admin && <RecentResults />}
			{learner && !totalsHidden && tutorOpen && (
				<Dialog open={tutorOpen} onOpenChange={setTutorOpen}>
					<DialogContent className="h-dvh! max-h-dvh! max-w-full! rounded-none! border-0 p-0!">
						<DialogHeader className="sr-only">
							<DialogTitle>{examText('Study Tutor', 'Gia sư AI')}</DialogTitle>
							<DialogDescription>
								{examText(
									'Get step-by-step explanations for questions you missed in this attempt.',
									'Nhận giải thích từng bước cho các câu em làm sai trong lượt này.',
								)}
							</DialogDescription>
						</DialogHeader>
						<AiChatPanel
							mode="StudyTutor"
							initialPrompt={
								questionIndex === undefined
									? undefined
									: examText('Explain question ', 'Giải thích giúp mình câu ') +
										(questionIndex + 1)
							}
							resultId={result.id}
							topicId={result.quiz.primaryTopicId ?? null}
							title={result.quiz.title}
						/>
					</DialogContent>
				</Dialog>
			)}
		</div>
	);
}

export default QuizResultsContainer;

function RecentResults() {
	const results = useMyResults(1, 4);
	if (!results.data?.items.length) return null;
	return (
		<section className="rounded-container border bg-surface p-5">
			<h2 className="type-h2 mb-3">
				{examText('Recent attempts', 'Lịch sử làm bài gần đây')}
			</h2>
			<div className="hidden grid-cols-[minmax(0,2fr)_minmax(0,0.9fr)_minmax(0,1fr)_auto_auto_auto] items-center gap-3 pb-2 type-caption text-text-secondary md:grid">
				<span>{examText('Quiz', 'Bài trắc nghiệm')}</span>
				<span>{examText('Source', 'Nguồn')}</span>
				<span>{examText('Date', 'Thời gian')}</span>
				<span>{examText('Duration', 'Thời lượng')}</span>
				<span>{examText('Result', 'Kết quả')}</span>
				<span className="text-right">{examText('Score', 'Điểm')}</span>
			</div>
			{results.data.items.map((r) => {
				const sourceLabel =
					ADMIN_MESSAGES.sources[r.source as keyof typeof ADMIN_MESSAGES.sources] ??
					r.source;
				const hasScore = (r.answersRevealed || r.scoreOnly) && r.maxScore > 0;
				return (
					<Link
						key={r.id}
						to={APP_ROUTES.quizResults(r.quizId, r.id)}
						className="grid grid-cols-[1fr_auto] items-center gap-2 border-t border-border-subtle py-4 text-sm hover:text-brand-strong md:grid-cols-[minmax(0,2fr)_minmax(0,0.9fr)_minmax(0,1fr)_auto_auto_auto] md:gap-3"
					>
						<div className="min-w-0">
							<strong className="block wrap-anywhere">{r.quizTitle}</strong>
							<span className="mt-1 flex flex-wrap items-center gap-1.5 text-xs text-text-secondary md:hidden">
								<span>{sourceLabel}</span>
								<span>·</span>
								<span>
									{r.answersRevealed && r.maxScore > 0
										? r.isPassed
											? ADMIN_MESSAGES.passed
											: ADMIN_MESSAGES.failed
										: !r.answersRevealed && !r.scoreOnly
											? ADMIN_MESSAGES.hidden
											: '—'}
								</span>
							</span>
						</div>
						<span className="hidden text-text-secondary md:block">{sourceLabel}</span>
						<span className="hidden tabular-nums text-text-secondary md:block">
							{formatDateTime(r.attemptedAt)}
						</span>
						<span className="hidden font-mono tabular-nums text-text-secondary md:block">
							{formatDuration(r.timeTaken)}
						</span>
						<span className="hidden md:inline-flex">
							{r.answersRevealed && r.maxScore > 0 ? (
								<span
									className={
										'rounded-full px-2.5 py-0.5 text-xs font-semibold ' +
										(r.isPassed
											? 'bg-success-subtle text-success-foreground'
											: 'bg-danger-subtle text-danger-foreground')
									}
								>
									{r.isPassed ? ADMIN_MESSAGES.passed : ADMIN_MESSAGES.failed}
								</span>
							) : !r.answersRevealed && !r.scoreOnly ? (
								<span className="rounded-full bg-warning-subtle px-2.5 py-0.5 text-xs font-semibold text-warning-foreground">
									{ADMIN_MESSAGES.hidden}
								</span>
							) : (
								<span className="text-text-muted">—</span>
							)}
						</span>
						<strong className="text-right font-mono tabular-nums">
							{hasScore
								? formatPoints(r.score) + ' / ' + formatPoints(r.maxScore)
								: '—'}
						</strong>
					</Link>
				);
			})}
		</section>
	);
}
