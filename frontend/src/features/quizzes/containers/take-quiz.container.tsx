import { QuestionMapView } from '../views/question-map.view';
import { AttemptAnswerView } from '../views/attempt-answer.view';
import { useAttemptShortcuts } from '../hooks/use-attempt-shortcuts';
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
import { ConfirmDialog } from '@/shared/ui/confirm-dialog';
import { LoadError } from '@/shared/ui/load-error';
import { PageLoader } from '@/shared/ui/page-loader';
import { TAKE_QUIZ_MESSAGES as M } from '../configurations/messages.const';
import { useSession } from '@/shared/auth/use-session';
import { retryQuiz } from '../utils/retry.utility';
import { useQuizById, useResultById, useSubmitResultMutation } from '../hooks/quizzes.queries';
import { useTakeQuizState } from '../hooks/use-take-quiz-state';
import type { SubmitResultAnswerRequest } from '../models/request/submit-result.request';
import type { AnswerableQuestion } from '../models/view/answer-input.model';
import { isAnswered, seededShuffle, toAnswerFields } from '../utils/answer-input.utility';

const LOW_TIME_SECONDS = 60;

export function TakeQuizContainer() {
	const { quizId: rawQuizId } = useParams<{ quizId: string }>();
	const quizId = parseEntityId(rawQuizId);
	const [params] = useSearchParams();
	const pinned = params.get('publishedId');
	const retry = params.get('retryOfResultId');
	if (retry !== null)
		return (
			<RetryContainer
				quizId={quizId}
				originalId={pinned === null ? parseEntityId(retry) : undefined}
			/>
		);
	return <SoloContainer quizId={quizId} pinned={pinned} />;
}
function RetryContainer({ quizId, originalId }: { quizId?: number; originalId?: number }) {
	const { user } = useSession();
	const original = useResultById(originalId);
	const quiz = useMemo(
		() =>
			original.data && original.data.id === originalId && original.data.quiz.id === quizId
				? retryQuiz(original.data, user?.id)
				: undefined,
		[original.data, originalId, quizId, user?.id],
	);
	if (original.isLoading) return <PageLoader />;
	if (!quiz || !originalId)
		return (
			<LoadError
				mode="page"
				title={M.loadErrorTitle}
				message={M.loadErrorMessage}
				onRetry={original.isError ? () => void original.refetch() : undefined}
			/>
		);
	return <QuizAttempt key={originalId} quiz={quiz} retryOfResultId={originalId} />;
}
function SoloContainer({ quizId, pinned }: { quizId?: number; pinned: string | null }) {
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
			<div className="page-data">
				<LoadError
					mode="page"
					title={M.loadErrorTitle}
					message={M.loadErrorMessage}
					onRetry={() => void quizQuery.refetch()}
				/>
			</div>
		);
	}

	return <QuizAttempt key={quiz.id} quiz={quiz} />;
}

interface AssignedAttempt {
	id: number;
	title: string;
	deadline: string;
	expectedAttemptCount: number;
	refresh: () => void;
	check: () => Promise<number | null>;
}
export function QuizAttempt({
	quiz,
	assignment,
	retryOfResultId,
}: {
	quiz: TakeQuizResponse;
	assignment?: AssignedAttempt;
	retryOfResultId?: number;
}) {
	const navigate = useNavigate();
	const [mapOpen, setMapOpen] = useState(false);
	const [shortcuts, setShortcuts] = useState(true);
	const heading = useRef<HTMLDivElement>(null);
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
				notify.info(M.retryAllowed);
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
				...(retryOfResultId ? { retryOfResultId } : {}),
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
		setMapOpen(false);
		notify.info(M.timeUpToast);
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
	const items = questions.map((q) => ({
		id: q.id,
		answered: isAnswered(q, state.answers[q.id]),
		flagged: state.flaggedQuestionIds.includes(q.id),
	}));
	const unansweredCount = items.filter((item) => !item.answered).length;
	const isLastQuestion = safeIndex === total - 1;
	const busy = submitMutation.isPending || checking || uncertain;
	const sixth = useAttemptShortcuts(
		answerable,
		state,
		dispatch,
		safeIndex,
		total,
		shortcuts && !busy && !mapOpen && !state.confirmOpen && leaveBlocker.state !== 'blocked',
	);
	useEffect(() => {
		const frame = window.setTimeout(() => {
			heading.current?.focus({ preventScroll: true });
			heading.current?.scrollIntoView?.({ block: 'start' });
		});
		return () => window.clearTimeout(frame);
	}, [question.id]);
	const jump = (index: number) => {
		setMapOpen(false);
		dispatch({ type: 'goToQuestion', index });
	};
	const low = remainingSeconds !== null && remainingSeconds < LOW_TIME_SECONDS;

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
		<div className="flex h-dvh flex-col bg-surface-subtle text-text-primary">
			<header className="shrink-0 border-b border-border-subtle bg-surface">
				<div className="mx-auto w-full max-w-3xl px-4 py-2 sm:px-6">
					<div className="flex items-center gap-2 sm:gap-4">
						<Button
							variant="ghost"
							className="min-h-11 px-2"
							disabled={submitMutation.isPending}
							onClick={() =>
								navigate(
									assignment
										? APP_ROUTES.assignment(assignment.id)
										: retryOfResultId
											? APP_ROUTES.quizResults(quiz.id, retryOfResultId)
											: APP_ROUTES.quizDetail(quiz.id),
								)
							}
						>
							<ChevronLeft aria-hidden="true" />
							{M.exit}
						</Button>
						<h1
							className="min-w-0 flex-1 line-clamp-2 wrap-anywhere py-0.5 font-semibold leading-snug"
							title={quiz.title}
						>
							{quiz.title}
						</h1>
						<span
							role="timer"
							className={cn(
								'flex shrink-0 items-center gap-1.5 text-sm font-semibold tabular-nums',
								low && 'text-danger',
							)}
						>
							<Clock aria-hidden="true" className="size-4" />
							{remainingSeconds === null
								? formatDuration(elapsedSeconds)
								: M.timeLeft(formatDuration(remainingSeconds))}
						</span>
						<span className="sr-only" aria-live="polite" aria-atomic="true">
							{remainingSeconds !== null &&
								remainingSeconds > 0 &&
								(low
									? M.minuteWarning
									: M.minutesLeft(Math.ceil(remainingSeconds / 60)))}
						</span>
					</div>
					{assignment && (
						<p className="mb-2 flex flex-wrap justify-between gap-x-3 text-sm text-text-secondary">
							<span className="min-w-0 flex-1 truncate" title={assignment.title}>
								{assignment.title}
							</span>
							<span>{assignment.deadline}</span>
						</p>
					)}
					<QuestionMapView
						items={items}
						current={safeIndex}
						open={mapOpen}
						onOpenChange={setMapOpen}
						onJump={jump}
						onSubmit={() => {
							setMapOpen(false);
							handleSubmitClick();
						}}
						shortcuts={shortcuts}
						onShortcutsChange={setShortcuts}
						disabled={busy}
					/>
				</div>
			</header>
			<div className="min-h-0 flex-1 overflow-y-auto">
				<div className="mx-auto w-full max-w-3xl space-y-5 px-4 py-5 sm:px-6 sm:py-9">
					{uncertain && (
						<div role="alert" className="flex flex-wrap items-center gap-3">
							<p>{M.verifySubmission}</p>
							<Button disabled={checking} onClick={() => void checkSubmission()}>
								{M.checkSubmission}
							</Button>
						</div>
					)}
					<div className="flex items-start gap-3">
						<div
							ref={heading}
							tabIndex={-1}
							role="heading"
							aria-level={2}
							className="min-w-0 flex-1 scroll-mt-9 text-xl leading-snug font-semibold wrap-anywhere focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring sm:text-2xl"
						>
							<QuestionContent question={question} number={safeIndex + 1} />
						</div>
						<Button
							type="button"
							disabled={busy}
							variant={isFlagged ? 'secondary' : 'ghost'}
							aria-pressed={isFlagged}
							className="min-h-11 shrink-0 px-2"
							onClick={() =>
								dispatch({ type: 'toggleFlag', questionId: question.id })
							}
						>
							<Flag
								className={cn('size-4', isFlagged && 'fill-current text-warning')}
								aria-hidden="true"
							/>
							{isFlagged ? M.unflagButton : M.flagButton}
							{shortcuts && (
								<kbd
									aria-hidden="true"
									className="hidden text-xs text-text-secondary sm:block"
								>
									{sixth ? M.alternateFlagKey : M.flagKey}
								</kbd>
							)}
						</Button>
					</div>
					<QuestionMedia question={question} />
					<AttemptAnswerView
						key={question.id}
						disabled={busy}
						shortcuts={shortcuts}
						question={answerable}
						value={state.answers[question.id]}
						onChange={(value) =>
							dispatch({ type: 'setAnswer', questionId: question.id, value })
						}
					/>
				</div>
			</div>
			<footer className="shrink-0 border-t border-border-default bg-surface pb-[env(safe-area-inset-bottom)]">
				<div className="mx-auto flex w-full max-w-3xl flex-wrap items-center gap-2 px-3 py-3 sm:px-6">
					<Button
						variant="outline"
						className="min-h-11 px-2 sm:px-4"
						aria-label={M.previousButton}
						disabled={safeIndex === 0 || busy}
						onClick={() => jump(safeIndex - 1)}
					>
						<ChevronLeft aria-hidden="true" />
						<span className="hidden sm:inline">{M.previousButton}</span>
					</Button>
					<Button
						className="ml-auto min-h-11 px-3"
						variant={isLastQuestion ? 'default' : 'ghost'}
						disabled={busy}
						onClick={() => (isLastQuestion ? setMapOpen(true) : handleSubmitClick())}
					>
						{submitMutation.isPending
							? M.submittingButton
							: isLastQuestion
								? M.review
								: M.submitButton}
					</Button>
					{!isLastQuestion && (
						<Button
							className="min-h-11 px-3 sm:px-5"
							disabled={busy}
							onClick={() => jump(safeIndex + 1)}
						>
							{M.nextButton}
							<ChevronRight aria-hidden="true" />
						</Button>
					)}
				</div>
			</footer>
			<ConfirmDialog
				open={state.confirmOpen}
				onOpenChange={(open) => dispatch({ type: 'setConfirmOpen', open })}
				title={M.confirmTitle}
				message={
					unansweredCount === 0
						? M.confirmMessageFlagged(state.flaggedQuestionIds.length)
						: M.confirmMessageUnanswered(unansweredCount)
				}
				confirmText={M.confirmSubmit}
				onConfirm={submitAttempt}
			/>

			<ConfirmDialog
				open={leaveBlocker.state === 'blocked'}
				onOpenChange={(open) => {
					if (!open && leaveBlocker.state === 'blocked') leaveBlocker.reset();
				}}
				title={M.leaveTitle}
				message={M.leaveMessage}
				confirmText={M.leaveConfirm}
				cancelText={M.leaveCancel}
				tone="danger"
				onConfirm={() => {
					if (leaveBlocker.state === 'blocked') leaveBlocker.proceed();
				}}
			/>
		</div>
	);
}

export default TakeQuizContainer;
