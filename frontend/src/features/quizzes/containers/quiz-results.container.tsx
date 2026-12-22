import { AiChatPanel } from '@/features/ai-chat';
import { activePersona } from '@/shared/auth/permissions';
import { useState } from 'react';
import { localize as examText } from '@/lib/language';
import { useSession } from '@/shared/auth/use-session';
import { missedQuestions } from '../utils/retry.utility';
import { PageHeader } from '@/shared/ui/page-header';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { APP_ROUTES } from '@/config/app-routes';
import { parseEntityId } from '@/lib/entity-id';
import { RotateCcw, Sparkles } from '@/shared/icons';
import { Alert, AlertDescription, AlertTitle } from '@/shared/ui/alert';
import { Button } from '@/shared/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/shared/ui/card';
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogHeader,
	DialogTitle,
} from '@/shared/ui/dialog';
import { LoadError } from '@/shared/ui/load-error';
import { PageLoader } from '@/shared/ui/page-loader';
import {
	ADMIN_MESSAGES,
	QUIZ_RESULTS_MESSAGES,
	QUIZZES_BROWSE_MESSAGES,
} from '../configurations/messages.const';
import { useResultById } from '../hooks/quizzes.queries';
import { ResultBandView } from '../views/result-band.view';
import { ResultQuestionReviewView } from '../views/result-question-review.view';

export function QuizResultsContainer({ admin = false, embedded = false }: { admin?: boolean; embedded?: boolean } = {}) {
	const { quizId: rawQuizId, resultId: rawResultId } = useParams<{
		quizId: string;
		resultId: string;
	}>();
	const navigate = useNavigate();
	const { user } = useSession();
	const [params] = useSearchParams();
	const back = APP_ROUTES.adminResults + (params.size ? '?' + params.toString() : '');
	const resultId = parseEntityId(rawResultId);

	const [prioritizedId, setPrioritizedId] = useState<number | null>(null);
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

	return (
		<div className={embedded ? 'space-y-4' : 'page-reading space-y-6'}>
			{embedded ? <h2 className="break-words text-lg font-semibold">{result.quiz.title}</h2> : (
				<PageHeader
					actions={(
						<div className="flex flex-wrap gap-3">
							{admin ? (
								<Button asChild variant="outline">
									<Link to={back}>{ADMIN_MESSAGES.back}</Link>
								</Button>
							) : !learner ? null : result.assignmentId ? (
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
									{result.canRetake && <Button
										type="button"
										onClick={() => navigate(APP_ROUTES.quizTake(quizId))}
										variant={missed ? 'outline' : 'default'}
									>
										<RotateCcw className="mr-1.5 h-4 w-4" aria-hidden="true" />
										{QUIZ_RESULTS_MESSAGES.retakeButton}
									</Button>}
									<Button asChild variant="outline">
										<Link to={APP_ROUTES.quizDetail(quizId)}>
											{QUIZ_RESULTS_MESSAGES.backToQuizButton}
										</Link>
									</Button>
								</>
							)}
						</div>
					)}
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
			)}
			{admin && !embedded && (
				<p>
					{ADMIN_MESSAGES.attempt} #{result.id} · {studentName}
				</p>
			)}
			<Card className="border-border-default bg-surface">
				<CardContent className="space-y-5 study-score p-4 sm:p-6">
					{learner && (
						<p role="status" className="font-semibold text-success-foreground">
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
					<ResultBandView result={result} />
					{learner && (
						<div className="flex flex-wrap items-center justify-between gap-3">
							{result.attemptLimit != null && result.attemptsUsed != null && (
								<span className="text-sm text-text-secondary">
									{examText('Attempts used', 'Số lượt đã dùng')} · {result.attemptsUsed}
									{examText(' of ', ' trên ')}{result.attemptLimit}
								</span>
							)}
							<Button asChild>
								{!totalsHidden && !result.isPassed && result.incorrectAnswersCount > 0
									? <Link to={APP_ROUTES.learning + '#mistakes'}>{examText('Review mistakes', 'Ôn câu sai')}</Link>
									: <Link to={APP_ROUTES.quizzesAll}>{examText('Find another quiz', 'Tìm bài luyện tiếp')}</Link>}
							</Button>
						</div>
					)}
				</CardContent>
			</Card>

			<Card className="border-border-default bg-surface">
				<CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2">
					<CardTitle className="text-lg text-text-primary">
						{QUIZ_RESULTS_MESSAGES.reviewTitle}
					</CardTitle>
					{learner && !totalsHidden && (
						<Button type="button" variant="outline" size="sm" onClick={() => setTutorOpen(true)}>
							<Sparkles aria-hidden="true" className="mr-1.5 h-4 w-4" />
							{examText('Ask AI Tutor', 'Hỏi gia sư AI')}
						</Button>
					)}
				</CardHeader>
				<CardContent className="space-y-4">
					{totalsHidden ? (
						<Alert>
							<AlertTitle>{QUIZ_RESULTS_MESSAGES.answersHiddenTitle}</AlertTitle>
							<AlertDescription>
								{result.quiz.examSettings && !result.assignmentId
									? result.quiz.examSettings.answerRelease === 'never'
										? examText('Answers are private.', 'Đề này không công bố đáp án.')
										: examText('Review opens after the exam closes.', 'Đáp án sẽ hiển thị sau khi đóng đề.')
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
										aria-pressed={prioritize}
										onClick={() => setPrioritizedId(prioritize ? null : result.id)}
									>
										{examText('Prioritize questions to review', 'Ưu tiên câu cần ôn')}
									</Button>
									<span role="status" className="text-xs text-text-muted">
										{prioritize ? QUIZ_RESULTS_MESSAGES.reviewOrderNote
											: result.attemptOrderKnown
												? examText('Attempt order', 'Thứ tự làm bài')
												: examText('Quiz order. Attempt order unavailable.', 'Thứ tự đề gốc. Không xác định được thứ tự lượt làm.')}
									</span>
								</div>
							)}
							{review.map(({ question, index, answer }) => (
								<ResultQuestionReviewView
									key={question.id}
									index={index}
									studentName={studentName}
									question={question}
									resultAnswer={answer}
								/>
							))}
						</>
					)}
				</CardContent>
			</Card>
			{learner && !totalsHidden && tutorOpen && (
				<Dialog open={tutorOpen} onOpenChange={setTutorOpen}>
					<DialogContent className="sm:max-w-2xl">
						<DialogHeader>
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
