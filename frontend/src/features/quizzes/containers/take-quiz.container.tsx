import { useEffect, useMemo, useRef, useState } from 'react';
import { useBlocker, useNavigate, useParams } from 'react-router-dom';
import { APP_ROUTES } from '@/config/app-routes';
import { cn } from '@/lib/cn';
import { parseEntityId } from '@/lib/entity-id';
import { formatDuration } from '@/lib/format';
import { useUnsavedChanges } from '@/shared/hooks/use-unsaved-changes';
import { ChevronLeft, ChevronRight, Clock, Flag } from '@/shared/icons';
import { notify } from '@/shared/notify';
import { Button } from '@/shared/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/shared/ui/card';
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
	const navigate = useNavigate();

	const quizQuery = useQuizById(quizId);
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
	}, [quizId]);

	// Solo attempts receive ordering items in their correct order; show them shuffled.
	const questions = useMemo<AnswerableQuestion[]>(
		() =>
			(quizQuery.data?.questions ?? []).map((q) => ({
				id: q.id,
				questionType: q.questionType,
				answers: q.questionType === 'Ordering' ? seededShuffle(q.answers, q.id) : q.answers,
				matchOptions: q.matchOptions ?? [],
			})),
		[quizQuery.data],
	);

	const quizData = quizQuery.data;
	const timeLimitSeconds = quizData?.timeMinutes ? quizData.timeMinutes * 60 : null;
	const remainingSeconds =
		timeLimitSeconds === null ? null : Math.max(0, timeLimitSeconds - elapsedSeconds);
	const hasStartedAnswering = Object.keys(state.answers).length > 0;

	const submitAttempt = async () => {
		if (!quizData || submittedRef.current) return;
		submittedRef.current = true;
		const timeTaken = Math.max(1, Math.floor((Date.now() - startedAtRef.current) / 1000));
		const resultAnswers = questions.flatMap<SubmitResultAnswerRequest>((q) => {
			const fields = toAnswerFields(q, state.answers[q.id]);
			return fields ? [{ questionId: q.id, ...fields }] : [];
		});

		try {
			const resultId = await submitMutation.mutateAsync({
				quizId: quizData.id,
				publishedId: quizData.publishedId,
				timeTaken,
				resultAnswers,
			});
			navigate(APP_ROUTES.quizResults(quizData.id, resultId), { replace: true });
		} catch (error) {
			submittedRef.current = false;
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

	if (quizQuery.isLoading) {
		return <PageLoader />;
	}

	const quiz = quizQuery.data;
	if (quizQuery.isError || !quiz || quiz.questions.length === 0) {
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
			<div className="flex flex-wrap items-center justify-between gap-4 rounded-lg border border-border-default bg-surface p-4">
				<div>
					<h1 className="text-lg font-bold text-text-primary">{quiz.title}</h1>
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
							disabled={submitMutation.isPending}
							onClick={handleSubmitClick}
						>
							{TAKE_QUIZ_MESSAGES.submitButton}
						</Button>
					)}
				</div>
			</div>

			<Progress
				value={progressValue}
				label={TAKE_QUIZ_MESSAGES.answeredCount(answeredCount, total)}
				className="h-2"
			/>

			<div className="grid gap-6 lg:grid-cols-[1fr_260px]">
				<Card className="border-border-default bg-surface">
					<CardHeader className="flex flex-row items-start justify-between gap-4">
						<CardTitle className="text-lg leading-snug text-text-primary">
							{safeIndex + 1}. {question.text}
						</CardTitle>
						<Button
							type="button"
							variant={isFlagged ? 'secondary' : 'ghost'}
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

					<CardContent className="space-y-4">
						{question.imageUrl && (
							<img
								src={question.imageUrl}
								alt={question.text}
								className="max-h-64 rounded-lg object-contain"
							/>
						)}

						{question.audioUrl && (
							<audio controls src={question.audioUrl} className="w-full">
								<track kind="captions" />
							</audio>
						)}

						<AnswerInputView
							key={question.id}
							question={answerable}
							value={state.answers[question.id]}
							onChange={(value) =>
								dispatch({ type: 'setAnswer', questionId: question.id, value })
							}
						/>

						<div className="flex items-center justify-between pt-4">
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
									className="bg-brand text-brand-foreground hover:bg-brand-hover"
								>
									{TAKE_QUIZ_MESSAGES.nextButton}
									<ChevronRight className="ml-1 h-4 w-4" aria-hidden="true" />
								</Button>
							) : (
								<Button
									type="button"
									disabled={submitMutation.isPending}
									onClick={handleSubmitClick}
									className="bg-brand text-brand-foreground hover:bg-brand-hover"
								>
									{submitMutation.isPending
										? TAKE_QUIZ_MESSAGES.submittingButton
										: TAKE_QUIZ_MESSAGES.submitButton}
								</Button>
							)}
						</div>
					</CardContent>
				</Card>

				<Card className="h-fit border-border-default bg-surface">
					<CardHeader className="pb-3">
						<CardTitle className="text-sm font-semibold text-text-primary">
							{TAKE_QUIZ_MESSAGES.navigatorTitle}
						</CardTitle>
					</CardHeader>
					<CardContent className="grid grid-cols-5 gap-2">
						{quiz.questions.map((item, idx) => {
							const isCurrent = idx === safeIndex;
							const answered = isAnswered(questions[idx], state.answers[item.id]);
							const flagged = state.flaggedQuestionIds.includes(item.id);
							return (
								<button
									key={item.id}
									type="button"
									onClick={() => dispatch({ type: 'goToQuestion', index: idx })}
									className={cn(
										'relative flex h-9 cursor-pointer items-center justify-center rounded-md border text-xs font-medium transition-colors',
										isCurrent
											? 'border-brand bg-brand text-brand-foreground'
											: answered
												? 'border-brand-border bg-brand-subtle text-brand-hover'
												: 'border-border-default bg-surface text-text-secondary hover:bg-surface-subtle',
									)}
								>
									{idx + 1}
									{flagged && (
										<span className="absolute -right-1 -top-1 h-2 w-2 rounded-full bg-warning" />
									)}
								</button>
							);
						})}
					</CardContent>
				</Card>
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
