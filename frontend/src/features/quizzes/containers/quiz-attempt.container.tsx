import { ArcadeBoardView } from '../views/arcade-board.view';
import { completeAnswer, type Round } from '../utils/arcade.utility';
import { ARCADE_MESSAGES as A } from '../configurations/messages.const';
import { QuestionMapView } from '../views/question-map.view';
import { AttemptAnswerView } from '../views/attempt-answer.view';
import { AttemptTimerView } from '../views/attempt-timer.view';
import { useAttemptShortcuts } from '../hooks/use-attempt-shortcuts';
import { type AssignedAttempt, useSubmitAttempt } from '../hooks/use-submit-attempt';
import { QuestionContent, QuestionMedia } from '@/shared/ui/question-content';
import type { TakeQuizResponse } from '../models/response/quiz.response';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useBlocker, useNavigate } from 'react-router-dom';
import { APP_ROUTES } from '@/config/app-routes';
import { cn } from '@/lib/cn';
import { useUnsavedChanges } from '@/shared/hooks/use-unsaved-changes';
import { ChevronLeft, ChevronRight, Flag } from '@/shared/icons';
import { notify } from '@/shared/notify';
import { Button } from '@/shared/ui/button';
import { ConfirmDialog } from '@/shared/ui/confirm-dialog';
import { TAKE_QUIZ_MESSAGES as M } from '../configurations/messages.const';
import { useTakeQuizState } from '../hooks/use-take-quiz-state';
import type { SubmitResultAnswerRequest } from '../models/request/submit-result.request';
import type { AnswerValue } from '../models/view/answer-input.model';
import { isAnswered, prepareQuestions, toAnswerFields } from '../utils/answer-input.utility';

/** One attempt at a quiz: solo, retry, arcade pilot or an assignment. */
export function QuizAttempt({
	quiz,
	assignment,
	retryOfResultId,
	pilot,
}: {
	quiz: TakeQuizResponse;
	assignment?: AssignedAttempt;
	retryOfResultId?: number;
	pilot?: { rounds: Round[]; enabled: boolean };
}) {
	const navigate = useNavigate();
	const [mapOpen, setMapOpen] = useState(false);
	const [shortcuts, setShortcuts] = useState(true);
	const heading = useRef<HTMLDivElement>(null);
	const [state, dispatch] = useTakeQuizState();
	const startedAtRef = useRef<number>(Date.now());
	useEffect(() => {
		startedAtRef.current = Date.now();
	}, [quiz.id]);
	const attempt = useSubmitAttempt({
		quiz,
		assignment,
		retryOfResultId,
		isPilot: !!pilot,
		closeConfirm: () => dispatch({ type: 'setConfirmOpen', open: false }),
	});
	const { checking, uncertain, retryWarning, submittedRef } = attempt;

	const questions = useMemo(() => prepareQuestions(quiz, !!assignment), [quiz, assignment]);
	const [classic, setClassic] = useState(false);
	const [sound, setSound] = useState(false);
	// Each edit creates a new AnswerValue, invalidating the previous confirmation.
	const [confirmed, setConfirmed] = useState<Record<number, AnswerValue>>({});
	const activeRounds = pilot?.enabled && !classic ? pilot.rounds : undefined;
	const fallback = useCallback(() => {
		setClassic(true);
		notify.info(A.fallback);
		heading.current?.focus();
	}, []);
	useEffect(() => {
		if (pilot && !pilot.enabled && !classic) fallback();
	}, [pilot, classic, fallback]);

	const timeLimitSeconds = quiz.timeMinutes ? quiz.timeMinutes * 60 : null;
	const hasStartedAnswering = !!pilot || Object.keys(state.answers).length > 0;

	/** Resolves to false when the attempt failed and the player should try again; never rejects. */
	const submitAttempt = async () => {
		if (checking || uncertain || submittedRef.current) return true;
		if (pilot && unansweredCount > 0) {
			const index = items.findIndex((item) => !item.answered);
			dispatch({ type: 'setConfirmOpen', open: false });
			jump(index);
			window.setTimeout(() => heading.current?.focus());
			notify.info(A.incomplete(index + 1));
			return true;
		}
		const timeTaken = Math.max(1, Math.floor((Date.now() - startedAtRef.current) / 1000));
		const resultAnswers = questions.flatMap<SubmitResultAnswerRequest>((q) => {
			const fields = toAnswerFields(q, state.answers[q.id]);
			return fields ? [{ questionId: q.id, ...fields }] : [];
		});
		return attempt.submit(timeTaken, resultAnswers);
	};

	// A timed quiz hands in what the player has when the clock runs out.
	const handleTimeUp = () => {
		if (submittedRef.current) return;
		setMapOpen(false);
		notify.info(M.timeUpToast);
		dispatch({ type: 'setConfirmOpen', open: false });
		void submitAttempt();
	};

	useUnsavedChanges(hasStartedAnswering);
	const leaveBlocker = useBlocker(
		({ currentLocation, nextLocation }) =>
			hasStartedAnswering &&
			!submittedRef.current &&
			(currentLocation.pathname !== nextLocation.pathname ||
				(!!pilot && currentLocation.search !== nextLocation.search)),
	);

	const total = quiz.questions.length;
	const safeIndex = Math.min(state.currentIndex, total - 1);
	const question = quiz.questions[safeIndex];
	const answerable = questions[safeIndex];
	const isFlagged = state.flaggedQuestionIds.includes(question.id);
	const round = activeRounds?.[safeIndex] ?? 'classic';
	const board = round !== 'classic';
	const items = questions.map((q, index) => ({
		id: q.id,
		answered: pilot
			? completeAnswer(q, state.answers[q.id]) &&
				(pilot.rounds[index] === 'classic' || confirmed[q.id] === state.answers[q.id])
			: isAnswered(q, state.answers[q.id]),
		flagged: state.flaggedQuestionIds.includes(q.id),
	}));
	const confirmAnswer = (value: AnswerValue) => {
		dispatch({ type: 'setAnswer', questionId: question.id, value });
		setConfirmed((previous) => ({ ...previous, [question.id]: value }));
	};
	const classicDraft = state.answers[question.id];
	const unansweredCount = items.filter((item) => !item.answered).length;
	const isLastQuestion = safeIndex === total - 1;
	const busy = attempt.isPending || checking || uncertain;
	const sixth = useAttemptShortcuts(
		answerable,
		state,
		dispatch,
		safeIndex,
		total,
		!board &&
			shortcuts &&
			!busy &&
			!mapOpen &&
			!state.confirmOpen &&
			leaveBlocker.state !== 'blocked',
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

	// Ask first only when something may be unfinished: an unanswered or a flagged question.
	const handleSubmitClick = () => {
		if (retryWarning && !unansweredCount) {
			dispatch({ type: 'setConfirmOpen', open: true });
			return;
		}
		if (pilot || (unansweredCount === 0 && state.flaggedQuestionIds.length === 0)) {
			void submitAttempt();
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
							disabled={attempt.isPending}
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
						<AttemptTimerView
							startedAtRef={startedAtRef}
							timeLimitSeconds={timeLimitSeconds}
							onTimeUp={handleTimeUp}
						/>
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
						hideShortcuts={board}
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
							<Button
								disabled={checking}
								onClick={() => void attempt.checkSubmission()}
							>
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
							{!board && shortcuts && (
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
					{activeRounds && (
						<Button
							variant="outline"
							disabled={busy}
							className="min-h-11"
							onClick={() => {
								setClassic(true);
								heading.current?.focus();
							}}
						>
							{A.classic}
						</Button>
					)}
					{round !== 'classic' ? (
						<ArcadeBoardView
							key={question.id}
							game={round}
							disabled={busy}
							question={answerable}
							value={state.answers[question.id]}
							sound={sound}
							onSoundChange={setSound}
							confirmed={items[safeIndex].answered}
							onChange={(value) =>
								dispatch({ type: 'setAnswer', questionId: question.id, value })
							}
							onConfirm={confirmAnswer}
							onFallback={fallback}
						/>
					) : (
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
					)}
					{pilot &&
						!activeRounds &&
						pilot.rounds[safeIndex] !== 'classic' &&
						completeAnswer(answerable, classicDraft) &&
						(items[safeIndex].answered ? (
							<p role="status">{A.saved}</p>
						) : (
							<Button
								className="min-h-11"
								disabled={busy}
								onClick={() => confirmAnswer(classicDraft)}
							>
								{A.confirm}
							</Button>
						))}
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
						onClick={() =>
							isLastQuestion || pilot ? setMapOpen(true) : handleSubmitClick()
						}
					>
						{attempt.isPending
							? M.submittingButton
							: isLastQuestion || pilot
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
				title={retryWarning ? A.unknown : M.confirmTitle}
				message={
					retryWarning
						? A.retryWarning
						: unansweredCount === 0
							? M.confirmMessageFlagged(state.flaggedQuestionIds.length)
							: M.confirmMessageUnanswered(unansweredCount)
				}
				confirmText={M.confirmSubmit}
				onConfirm={async () => {
					// A rejection keeps the dialog open, so the player can submit again.
					if (!(await submitAttempt())) throw new Error('The attempt was not submitted.');
				}}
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
