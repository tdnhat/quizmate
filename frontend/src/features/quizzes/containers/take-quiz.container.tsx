import { Button as ActionButton } from '@ui-sdk/react/button';
import { QuestionContent, QuestionMedia } from '@/shared/ui/question-content';
import type { TakeQuizResponse } from '../models/response/quiz.response';
import { isApiError } from '@/shared/api/api-error';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useBlocker, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { APP_ROUTES } from '@/config/app-routes';
import { cn } from '@/lib/cn';
import { parseEntityId } from '@/lib/entity-id';
import { formatDuration } from '@/lib/format';
import { useUnsavedChanges } from '@/shared/hooks/use-unsaved-changes';
import { ChevronLeft, ChevronRight, Clock, Flag } from '@/shared/icons';
import { notify } from '@/shared/notify';
import { Button } from '@/shared/ui/button';
import { Card, CardContent, CardHeader } from '@/shared/ui/card';
import { ConfirmDialog } from '@/shared/ui/confirm-dialog';
import { LoadError } from '@/shared/ui/load-error';
import { PageLoader } from '@/shared/ui/page-loader';
import { Progress } from '@/shared/ui/progress';
import { TAKE_QUIZ_MESSAGES } from '../configurations/messages.const';
import { useQuizById, useSubmitResultMutation } from '../hooks/quizzes.queries';
import { useTakeQuizState } from '../hooks/use-take-quiz-state';
import type { SubmitResultAnswerRequest } from '../models/request/submit-result.request';
import type { AnswerableQuestion } from '../models/view/answer-input.model';
import { isAnswered, seededShuffle, toAnswerFields } from '../utils/answer-input.utility';
import { AnswerInputView } from '../views/answer-input.view';

const LOW_TIME_SECONDS = 60;

export function TakeQuizContainer() {
	const { quizId: rawQuizId } = useParams<{ quizId: string }>();
	const quizId = parseEntityId(rawQuizId);
	const [params] = useSearchParams();
	const pinned = params.get('publishedId');
	const quizQuery = useQuizById(quizId, pinned);
	if (quizQuery.isLoading) {
		return <PageLoader />;
	}

	const quiz = quizQuery.data;
	if (
		quizQuery.isError ||
		!quiz ||
		quiz.questions.length === 0 ||
		(pinned !== null &&
			(quiz.id !== quizId || String(quiz.publishedId) !== pinned || !quiz.publishedId))
	) {
		return (
			<div className="container mx-auto max-w-4xl p-4">
				<LoadError
					mode="page"
					title={TAKE_QUIZ_MESSAGES.loadErrorTitle}
					message={TAKE_QUIZ_MESSAGES.loadErrorMessage}
					onRetry={() => void quizQuery.refetch()}
				/>
			</div>
		);
	}

	return <QuizAttempt key={quiz.id} quiz={quiz} />;
}

interface AssignedAttempt {
	id: number;
	expectedAttemptCount: number;
	refresh: () => void;
	check: () => Promise<number | null>;
}
export function QuizAttempt({
	quiz,
	assignment,
}: {
	quiz: TakeQuizResponse;
	assignment?: AssignedAttempt;
}) {
	const navigate = useNavigate();
	const [checking, setChecking] = useState(false);
	const [uncertain, setUncertain] = useState(false);
	const submitMutation = useSubmitResultMutation();
	const [state, dispatch] = useTakeQuizState();
	const [elapsedSeconds, setElapsedSeconds] = useState(0);
	const startedAtRef = useRef<number>(Date.now());
	// Set before navigating to the results, so the leave guard lets that navigation through.
	const submittedRef = useRef(false);

	useEffect(() => {
		startedAtRef.current = Date.now();
		const timer = window.setInterval(() => {
			setElapsedSeconds(Math.floor((Date.now() - startedAtRef.current) / 1000));
		}, 1000);
		return () => window.clearInterval(timer);
	}, [quiz.id]);

	// Solo attempts receive ordering items in their correct order; show them shuffled.
	const questions = useMemo<AnswerableQuestion[]>(
		() =>
			quiz.questions.map((q) => ({
				id: q.id,
				questionType: q.questionType,
				answers:
					!assignment && q.questionType === 'Ordering'
						? seededShuffle(q.answers, q.id)
						: q.answers,
				matchOptions: q.matchOptions ?? [],
			})),
		[quiz, assignment],
	);

	const quizData = quiz;
	const timeLimitSeconds = quizData?.timeMinutes ? quizData.timeMinutes * 60 : null;
	const remainingSeconds =
		timeLimitSeconds === null ? null : Math.max(0, timeLimitSeconds - elapsedSeconds);
	const hasStartedAnswering = Object.keys(state.answers).length > 0;

	const checkSubmission = async () => {
		if (!assignment) return;
		setChecking(true);
		try {
			const resultId = await assignment.check();
			if (resultId) {
				submittedRef.current = true;
				assignment.refresh();
				navigate(APP_ROUTES.quizResults(quiz.id, resultId), { replace: true });
			} else {
				setUncertain(false);
				notify.info(TAKE_QUIZ_MESSAGES.retryAllowed);
			}
		} catch (error) {
			notify.error(error);
		} finally {
			setChecking(false);
		}
	};
	const submitAttempt = async () => {
		if (checking || uncertain || submittedRef.current) return;
		submittedRef.current = true;
		const timeTaken = Math.max(1, Math.floor((Date.now() - startedAtRef.current) / 1000));
		const resultAnswers = questions.flatMap<SubmitResultAnswerRequest>((q) => {
			const fields = toAnswerFields(q, state.answers[q.id]);
			return fields ? [{ questionId: q.id, ...fields }] : [];
		});

		try {
			const resultId = await submitMutation.mutateAsync({
				...(assignment
					? {
							assignmentId: assignment.id,
							expectedAttemptCount: assignment.expectedAttemptCount,
						}
					: {}),
				quizId: quizData.id,
				publishedId: quizData.publishedId,
				timeTaken,
				resultAnswers,
			});
			assignment?.refresh();
			navigate(APP_ROUTES.quizResults(quizData.id, resultId), { replace: true });
		} catch (error) {
			submittedRef.current = false;
			if (
				assignment &&
				(!isApiError(error) ||
					error.isNetworkError ||
					error.status === 0 ||
					error.status === 409 ||
					error.status >= 500 ||
					error.status === 408)
			) {
				dispatch({ type: 'setConfirmOpen', open: false });
				setUncertain(true);
				await checkSubmission();
				return;
			}
			notify.error(error);
			throw error;
		}
	};

	// A timed quiz hands in what the player has when the clock runs out.
	const isTimeUp = remainingSeconds === 0;
	useEffect(() => {
		if (!isTimeUp || submittedRef.current) return;
		notify.info(TAKE_QUIZ_MESSAGES.timeUpToast);
		dispatch({ type: 'setConfirmOpen', open: false });
		// The error is already shown; there is nothing more to do here.
		submitAttempt().catch(() => {});
		// Runs once when time is up; submitAttempt reads the latest answers when it is called.
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [isTimeUp]);

	useUnsavedChanges(hasStartedAnswering);
	const leaveBlocker = useBlocker(
		({ currentLocation, nextLocation }) =>
			hasStartedAnswering &&
			!submittedRef.current &&
			currentLocation.pathname !== nextLocation.pathname,
	);

	const total = quiz.questions.length;
	const safeIndex = Math.min(state.currentIndex, total - 1);
	const question = quiz.questions[safeIndex];
	const answerable = questions[safeIndex];
	const isFlagged = state.flaggedQuestionIds.includes(question.id);
	const answeredCount = questions.filter((q) => isAnswered(q, state.answers[q.id])).length;
	const unansweredCount = total - answeredCount;
	const progressValue = Math.round((answeredCount / total) * 100);
	const isLastQuestion = safeIndex === total - 1;

	// Ask first only when something may be unfinished: an unanswered or a flagged question.
	const handleSubmitClick = () => {
		if (unansweredCount === 0 && state.flaggedQuestionIds.length === 0) {
			// The error is already shown by submitAttempt.
			submitAttempt().catch(() => {});
			return;
		}
		dispatch({ type: 'setConfirmOpen', open: true });
	};

	return (
		<div className="container mx-auto max-w-6xl space-y-6 p-4">
			<div className="flex flex-wrap items-center justify-between gap-4 border-b border-border-default pb-4">
				<div>
					<h1 className="text-lg font-semibold text-text-primary [overflow-wrap:anywhere]">
						{quiz.title}
					</h1>
					<p className="text-xs text-text-secondary">
						{TAKE_QUIZ_MESSAGES.questionProgress(safeIndex + 1, total)} ·{' '}
						{TAKE_QUIZ_MESSAGES.answeredCount(answeredCount, total)}
					</p>
				</div>

				<div className="flex items-center gap-3">
					<span
						className={cn(
							'flex items-center gap-1.5 rounded-md bg-surface-subtle px-3 py-1.5 text-sm font-medium tabular-nums',
							remainingSeconds !== null && remainingSeconds <= LOW_TIME_SECONDS
								? 'text-danger'
								: 'text-text-primary',
						)}
					>
						<Clock className="h-4 w-4 text-brand" aria-hidden="true" />
						{remainingSeconds === null
							? formatDuration(elapsedSeconds)
							: TAKE_QUIZ_MESSAGES.timeLeft(formatDuration(remainingSeconds))}
					</span>

					{/* On the last question the Submit button sits under the answer instead. */}
					{!isLastQuestion && (
						<Button
							type="button"
							variant="outline"
							disabled={submitMutation.isPending || checking || uncertain}
							onClick={handleSubmitClick}
						>
							{TAKE_QUIZ_MESSAGES.submitButton}
						</Button>
					)}
				</div>
			</div>

			{uncertain && (
				<div role="alert" className="flex flex-wrap items-center gap-3">
					<p>{TAKE_QUIZ_MESSAGES.verifySubmission}</p>
					<Button disabled={checking} onClick={() => void checkSubmission()}>
						{TAKE_QUIZ_MESSAGES.checkSubmission}
					</Button>
				</div>
			)}
			<Progress
				value={progressValue}
				label={TAKE_QUIZ_MESSAGES.answeredCount(answeredCount, total)}
				className="h-2"
			/>

			<div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_260px]">
				<Card className="border-border-default bg-surface">
					<CardHeader className="flex-row flex-wrap items-start justify-between gap-3 px-4 sm:px-6">
						<div
							role="heading"
							aria-level={2}
							className="min-w-0 flex-1 text-lg leading-snug font-semibold text-text-primary [overflow-wrap:anywhere]"
						>
							<QuestionContent question={question} number={safeIndex + 1} />
						</div>
						<Button
							type="button"
							variant={isFlagged ? 'secondary' : 'ghost'}
							aria-pressed={isFlagged}
							size="sm"
							onClick={() =>
								dispatch({ type: 'toggleFlag', questionId: question.id })
							}
						>
							<Flag
								className={cn(
									'mr-1.5 h-4 w-4',
									isFlagged && 'fill-current text-warning',
								)}
								aria-hidden="true"
							/>
							{isFlagged
								? TAKE_QUIZ_MESSAGES.unflagButton
								: TAKE_QUIZ_MESSAGES.flagButton}
						</Button>
					</CardHeader>

					<CardContent className="space-y-4 px-4 sm:px-6">
						<QuestionMedia question={question} />

						<AnswerInputView
							key={question.id}
							question={answerable}
							value={state.answers[question.id]}
							onChange={(value) =>
								dispatch({ type: 'setAnswer', questionId: question.id, value })
							}
						/>

						<div className="flex items-center justify-between gap-2 border-t border-border-default pt-4">
							<Button
								type="button"
								variant="outline"
								disabled={safeIndex === 0}
								onClick={() =>
									dispatch({ type: 'goToQuestion', index: safeIndex - 1 })
								}
							>
								<ChevronLeft className="mr-1 h-4 w-4" aria-hidden="true" />
								{TAKE_QUIZ_MESSAGES.previousButton}
							</Button>

							{safeIndex < total - 1 ? (
								<Button
									type="button"
									onClick={() =>
										dispatch({ type: 'goToQuestion', index: safeIndex + 1 })
									}
								>
									{TAKE_QUIZ_MESSAGES.nextButton}
									<ChevronRight className="ml-1 h-4 w-4" aria-hidden="true" />
								</Button>
							) : (
								<Button
									type="button"
									disabled={submitMutation.isPending || checking || uncertain}
									onClick={handleSubmitClick}
								>
									{submitMutation.isPending
										? TAKE_QUIZ_MESSAGES.submittingButton
										: TAKE_QUIZ_MESSAGES.submitButton}
								</Button>
							)}
						</div>
					</CardContent>
				</Card>

				<aside className="h-fit rounded-lg border border-border-default p-4">
					<div className="pb-3">
						<h2 className="text-sm font-semibold text-text-primary">
							{TAKE_QUIZ_MESSAGES.navigatorTitle}
						</h2>
					</div>
					<div className="grid grid-cols-[repeat(auto-fill,minmax(2.25rem,1fr))] gap-2">
						{quiz.questions.map((item, idx) => {
							const isCurrent = idx === safeIndex;
							const answered = isAnswered(questions[idx], state.answers[item.id]);
							const flagged = state.flaggedQuestionIds.includes(item.id);
							return (
								<ActionButton
									key={item.id}
									type="button"
									aria-current={isCurrent ? 'step' : undefined}
									aria-label={TAKE_QUIZ_MESSAGES.navigatorQuestionLabel(
										idx + 1,
										answered,
										flagged,
									)}
									onClick={() => dispatch({ type: 'goToQuestion', index: idx })}
									className={cn(
										'relative flex h-9 cursor-pointer items-center justify-center rounded-md border text-xs font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring',
										isCurrent
											? 'border-brand bg-brand text-brand-foreground'
											: answered
												? 'border-brand-border bg-brand-subtle text-brand-hover'
												: 'border-border-default bg-surface text-text-secondary hover:bg-surface-subtle',
									)}
								>
									{idx + 1}
									{answered && (
										<span aria-hidden="true" className="ml-0.5">
											✓
										</span>
									)}
									{flagged && (
										<Flag
											aria-hidden="true"
											className="absolute -right-1 -top-1 size-3 fill-warning text-warning"
										/>
									)}
								</ActionButton>
							);
						})}
					</div>
				</aside>
			</div>

			<ConfirmDialog
				open={state.confirmOpen}
				onOpenChange={(open) => dispatch({ type: 'setConfirmOpen', open })}
				title={TAKE_QUIZ_MESSAGES.confirmTitle}
				message={
					unansweredCount === 0
						? TAKE_QUIZ_MESSAGES.confirmMessageFlagged(state.flaggedQuestionIds.length)
						: TAKE_QUIZ_MESSAGES.confirmMessageUnanswered(unansweredCount)
				}
				confirmText={TAKE_QUIZ_MESSAGES.confirmSubmit}
				onConfirm={submitAttempt}
			/>

			<ConfirmDialog
				open={leaveBlocker.state === 'blocked'}
				onOpenChange={(open) => {
					if (!open && leaveBlocker.state === 'blocked') leaveBlocker.reset();
				}}
				title={TAKE_QUIZ_MESSAGES.leaveTitle}
				message={TAKE_QUIZ_MESSAGES.leaveMessage}
				confirmText={TAKE_QUIZ_MESSAGES.leaveConfirm}
				cancelText={TAKE_QUIZ_MESSAGES.leaveCancel}
				tone="danger"
				onConfirm={() => {
					if (leaveBlocker.state === 'blocked') leaveBlocker.proceed();
				}}
			/>
		</div>
	);
}

export default TakeQuizContainer;
