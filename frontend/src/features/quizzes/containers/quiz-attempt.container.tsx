import { localize } from '@/lib/language';
import { clearPractice, type restorePractice, savePractice } from '../utils/practice-draft.utility';
import { QuestionMapView } from '../views/question-map.view';
import { AttemptAnswerView } from '../views/attempt-answer.view';
import { AttemptTimerView } from '../views/attempt-timer.view';
import { useAttemptShortcuts } from '../hooks/use-attempt-shortcuts';
import { type AssignedAttempt, useSubmitAttempt } from '../hooks/use-submit-attempt';
import { QuestionContent, QuestionMedia } from '@/shared/ui/question-content';
import type { TakeQuizResponse } from '../models/response/quiz.response';
import { useEffect, useMemo, useRef, useState } from 'react';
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
import { isAnswered, prepareQuestions, toAnswerFields } from '../utils/answer-input.utility';

/** One attempt at a quiz: solo, retry, or an assignment. */
export function QuizAttempt({
	quiz,
	userId,
	assignment,
	retryOfResultId,
	learner,
	restored,
}: {
	userId?: number;
	learner?: number;
	restored?: ReturnType<typeof restorePractice>;
	quiz: TakeQuizResponse;
	assignment?: AssignedAttempt;
	retryOfResultId?: number;
}) {
	const navigate = useNavigate();
	const [mapOpen, setMapOpen] = useState(false);
	const [shortcuts, setShortcuts] = useState(true);
	const heading = useRef<HTMLDivElement>(null);
	const [state, dispatch] = useTakeQuizState(restored?.state);
	const [startedAt] = useState(() => Date.now() - (restored?.elapsedMs ?? 0));
	const startedAtRef = useRef(startedAt);
	const [saved, setSaved] = useState(false);
	const attempt = useSubmitAttempt({
		quiz,
		userId: userId ?? learner,
		assignment,
		retryOfResultId,
		onSubmitted: () => {
			if (learner) clearPractice(learner, quiz.id);
		},
		closeConfirm: () => dispatch({ type: 'setConfirmOpen', open: false }),
	});
	const { checking, aborting, uncertain, submittedRef } = attempt;

	const questions = useMemo(() => prepareQuestions(quiz, !!assignment), [quiz, assignment]);

	const timeLimitSeconds = quiz.timeMinutes ? quiz.timeMinutes * 60 : null;
	const hasStartedAnswering = Object.keys(state.answers).length > 0;

	useEffect(() => {
		if (!learner || !hasStartedAnswering || submittedRef.current) return;
		setSaved(savePractice(learner, quiz, state, Date.now() - startedAt));
	}, [learner, hasStartedAnswering, quiz, startedAt, state, submittedRef]);

	/** Resolves to false when the attempt failed and the player should try again; never rejects. */
	const submitAttempt = async () => {
		if (checking || uncertain || submittedRef.current) return true;
		const timeTaken = Math.max(1, Math.floor((Date.now() - startedAt) / 1000));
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
	const busy = attempt.isPending || checking || aborting || uncertain;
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

	// Ask first only when something may be unfinished: an unanswered or a flagged question.
	const handleSubmitClick = () => {
		if (unansweredCount === 0 && state.flaggedQuestionIds.length === 0) {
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
						shortcuts={shortcuts}
						onShortcutsChange={setShortcuts}
						disabled={busy}
					/>
				</div>
			</header>
			<div className="min-h-0 flex-1 overflow-y-auto">
				<div className="mx-auto w-full max-w-3xl space-y-5 px-4 py-5 sm:px-6 sm:py-9">
					{attempt.storageUnavailable && (
						<div
							role="alert"
							className="rounded-lg border border-warning bg-surface p-4 text-sm text-text-primary"
						>
							{M.submissionStorageUnavailable}
						</div>
					)}
					{uncertain && (
						<div
							role="alert"
							className="flex flex-wrap items-center gap-3 rounded-lg border border-border-default bg-surface p-4"
						>
							<p className="w-full text-sm text-text-primary">{M.verifySubmission}</p>
							<Button
								disabled={checking || aborting || attempt.isPending}
								loading={checking}
								onClick={() => void attempt.checkSubmission()}
							>
								{M.checkSubmission}
							</Button>
							{attempt.hasFrozenPayload && (
								<Button
									variant="outline"
									disabled={checking || aborting || attempt.isPending}
									loading={attempt.isPending}
									onClick={() => void attempt.resendSubmission()}
								>
									{M.retrySubmission}
								</Button>
							)}
							<Button
								variant="ghost"
								disabled={checking || aborting || attempt.isPending}
								loading={aborting}
								onClick={() => void attempt.abortPendingSubmission()}
							>
								{M.cancelPendingSubmission}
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
						{attempt.isPending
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
				title={saved ? localize('Pause practice?', 'Tạm dừng luyện tập?') : M.leaveTitle}
				message={
					saved
						? localize(
								'Continue from Home in this tab within 24 hours. Starting another practice replaces this draft.',
								'Bạn có thể làm tiếp từ Trang chủ trong thẻ này trong 24 giờ. Làm bài khác sẽ thay bản nháp này.',
							)
						: M.leaveMessage
				}
				confirmText={saved ? localize('Leave and save', 'Thoát và lưu') : M.leaveConfirm}
				cancelText={M.leaveCancel}
				tone="danger"
				onConfirm={() => {
					if (leaveBlocker.state === 'blocked') {
						if (learner && saved)
							savePractice(learner, quiz, state, Date.now() - startedAt);
						leaveBlocker.proceed();
					}
				}}
			/>
		</div>
	);
}
