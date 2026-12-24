import { useMediaQuery } from '@/shared/hooks/use-media-query';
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
import { ChevronLeft, ChevronRight, Flag, AlertTriangle } from '@/shared/icons';
import { notify } from '@/shared/notify';
import { Button } from '@/shared/ui/button';
import { ConfirmDialog } from '@/shared/ui/confirm-dialog';
import { ANSWER_INPUT_MESSAGES, TAKE_QUIZ_MESSAGES as M } from '../configurations/messages.const';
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
	const desktop = useMediaQuery('(min-width: 1024px)');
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
	const [offline, setOffline] = useState(() => !navigator.onLine);
	const verify = attempt.checkSubmission;
	useEffect(() => {
		const disconnect = () => setOffline(true);
		const reconnect = () => {
			setOffline(false);
			// A paused mutation resumes with the same key. Never start a second write.
			if (uncertain && !checking && !aborting && !attempt.isPending) void verify();
		};
		window.addEventListener('offline', disconnect);
		window.addEventListener('online', reconnect);
		return () => {
			window.removeEventListener('offline', disconnect);
			window.removeEventListener('online', reconnect);
		};
	}, [uncertain, checking, aborting, attempt.isPending, verify]);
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

	const navigation = (
		<footer className="sticky bottom-0 shrink-0 border-t border-border-default bg-surface pb-[env(safe-area-inset-bottom)]">
			<div className="mx-auto flex w-full justify-between items-center gap-2 px-3 py-3 sm:px-6">
				<Button
					variant="outline"
					className="min-h-11 px-2 sm:px-4"
					aria-label={M.previousButton}
					disabled={safeIndex === 0 || busy}
					onClick={() => jump(safeIndex - 1)}
				>
					<ChevronLeft aria-hidden="true" />
					<span className="inline">{M.previousButton}</span>
				</Button>
				<div className="min-w-0 flex-1 max-w-xs">
					{saved && (
						<p
							role="status"
							className="hidden text-center type-caption text-text-secondary lg:block"
						>
							{localize('Saved on this device', 'Đã lưu trên thiết bị này')}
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
				{isLastQuestion && (
					<Button disabled={busy} onClick={() => setMapOpen(true)}>
						{M.review}
					</Button>
				)}
			</div>
		</footer>
	);
	return (
		<div className="flex h-dvh flex-col bg-background-default text-text-primary">
			<header className="shrink-0 border-b border-border-subtle bg-surface">
				<div className="mx-auto w-full max-w-[1440px] px-3 py-2 sm:px-6">
					<div className="flex items-center gap-2 sm:gap-4">
						<Button
							variant="secondary"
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
							<span className="max-sm:sr-only">{M.exit}</span>
						</Button>
						<div className="max-sm:sr-only min-w-0 flex-1">
							<h1
								className="line-clamp-2 wrap-anywhere py-0.5 font-semibold leading-snug"
								title={quiz.title}
							>
								{quiz.title}
							</h1>
							<p className="type-caption tabular-nums text-text-secondary max-sm:hidden">
								{M.answeredCount(total - unansweredCount, total)}
							</p>
						</div>
						<div className="min-w-0 flex-1 sm:hidden">
							<span className="block text-sm font-semibold leading-snug">
								{M.questionProgress(safeIndex + 1, total)}
							</span>
							<span className="block text-xs tabular-nums text-text-secondary">
								{total - unansweredCount}/{total} {localize('answered', 'đã làm')}
							</span>
						</div>
						<AttemptTimerView
							startedAtRef={startedAtRef}
							timeLimitSeconds={timeLimitSeconds}
							onTimeUp={handleTimeUp}
							isAssignment={Boolean(assignment)}
						/>
						<Button
							className={cn('ml-auto min-h-11 px-3', assignment && 'lg:hidden')}
							disabled={busy}
							onClick={handleSubmitClick}
						>
							{attempt.isPending ? M.submittingButton : M.submitButton}
						</Button>
					</div>
					{assignment && (
						<p className="col-span-full row-start-2 flex flex-wrap justify-between gap-x-3 text-sm text-text-secondary">
							<span className="min-w-0 flex-1 truncate" title={assignment.title}>
								{assignment.title}
							</span>
							<span>{assignment.deadline}</span>
						</p>
					)}
				</div>
				<div aria-hidden="true" className="h-1 bg-surface-muted">
					<div
						className="h-full bg-brand-strong"
						style={{ width: ((total - unansweredCount) / total) * 100 + '%' }}
					/>
				</div>
			</header>
			{offline && (
				<p
					role="status"
					className="bg-warning-subtle px-4 py-2 text-center text-sm text-warning-foreground"
				>
					{attempt.isPending || uncertain
						? localize(
								'Offline. Keep this tab open while submission is pending.',
								'Mất kết nối. Hãy giữ tab này mở trong khi chờ xác nhận nộp bài.',
							)
						: localize(
								'Offline. Reconnect to submit your answers.',
								'Mất kết nối. Hãy kết nối lại để nộp bài.',
							)}
				</p>
			)}
			<div className="flex min-h-0 flex-1 flex-col overflow-y-auto py-5">
				<div
					className={cn(
						'mx-auto grid w-full max-w-[1360px] flex-1 items-start gap-5 px-3 sm:px-5 lg:grid-cols-[minmax(0,2fr)_minmax(19rem,1fr)]',
						!assignment && 'sm:max-lg:grid-rows-[auto_1fr]',
					)}
				>
					<div className="min-w-0 rounded-container border bg-surface lg:overflow-clip">
						<div className="space-y-5 p-4 sm:p-7">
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
									className="flex flex-wrap items-center gap-3 rounded-control border border-danger/30 bg-danger-subtle p-4 text-danger-foreground"
								>
									<p className="flex w-full items-start gap-2 text-sm font-medium">
										<AlertTriangle
											className="mt-0.5 size-4 shrink-0"
											aria-hidden="true"
										/>
										<span>
											{checking
												? localize(
														'Checking submission status…',
														'Đang xác minh trạng thái nộp bài…',
													)
												: M.verifySubmission}
										</span>
									</p>
									<Button
										disabled={
											offline || checking || aborting || attempt.isPending
										}
										loading={checking}
										onClick={() => void attempt.checkSubmission()}
									>
										{M.checkSubmission}
									</Button>
									{attempt.hasFrozenPayload && (
										<Button
											variant="outline"
											disabled={
												offline || checking || aborting || attempt.isPending
											}
											loading={attempt.isPending}
											onClick={() => void attempt.resendSubmission()}
										>
											{M.retrySubmission}
										</Button>
									)}
									<Button
										variant="secondary"
										disabled={
											offline || checking || aborting || attempt.isPending
										}
										loading={aborting}
										onClick={() => void attempt.abortPendingSubmission()}
									>
										{M.cancelPendingSubmission}
									</Button>
								</div>
							)}
							<div className="grid grid-cols-[1fr_auto] items-center gap-3">
								<div className="flex flex-wrap gap-2">
									<span className="hidden sm:inline type-caption rounded-full bg-brand-subtle px-3 py-1 text-brand-on-subtle">
										{M.questionProgress(safeIndex + 1, total)}
									</span>
									<span className="col-start-1 w-fit rounded-full bg-brand-subtle px-3 py-1 type-caption font-semibold text-brand-on-subtle">
										{
											ANSWER_INPUT_MESSAGES.questionTypeLabel[
												answerable.questionType
											]
										}
									</span>
								</div>
								<Button
									type="button"
									disabled={busy}
									variant="secondary"
									aria-pressed={isFlagged}
									className="min-h-11 shrink-0 px-2 aria-pressed:border-brand-default aria-pressed:bg-brand-subtle"
									onClick={() =>
										dispatch({ type: 'toggleFlag', questionId: question.id })
									}
								>
									<Flag
										className={cn(
											'size-4',
											isFlagged && 'fill-current text-warning',
										)}
										aria-hidden="true"
									/>
									<span className="max-sm:sr-only">
										{isFlagged ? M.unflagButton : M.flagButton}
									</span>
									{shortcuts && (
										<kbd
											aria-hidden="true"
											className="hidden text-xs text-text-secondary sm:block"
										>
											{sixth ? M.alternateFlagKey : M.flagKey}
										</kbd>
									)}
								</Button>

								<div
									ref={heading}
									tabIndex={-1}
									role="heading"
									aria-level={2}
									className="col-span-full min-w-0 scroll-mt-9 type-question wrap-anywhere focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring"
								>
									<QuestionContent question={question} number={safeIndex + 1} />
								</div>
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
						{desktop && navigation}
					</div>
					<aside
						className={cn(
							'order-first hidden min-w-0 rounded-container border bg-surface p-3 sm:block lg:order-last lg:p-5 lg:sticky lg:top-0 lg:block lg:max-h-[calc(100dvh-7rem)] lg:overflow-y-auto',
							assignment && 'sm:max-lg:hidden',
						)}
					>
						<h2 className="mb-4 type-h3 max-lg:sr-only">{M.navigatorTitle}</h2>
						<div className="flex gap-2 overflow-auto p-1 lg:grid lg:grid-cols-5">
							{items.map((item, i) => (
								<button
									type="button"
									key={item.id}
									disabled={busy}
									aria-current={i === safeIndex ? 'step' : undefined}
									aria-label={
										M.questionProgress(i + 1, total) +
										(item.flagged ? ' · ' + M.flagButton : '')
									}
									onClick={() => jump(i)}
									className={
										'min-h-10 min-w-10 rounded-control border font-semibold aria-[current=step]:ring-2 aria-[current=step]:ring-brand-default ' +
										(item.flagged
											? 'bg-warning-subtle border-warning text-warning-foreground'
											: item.answered
												? 'border-brand-default bg-brand-strong text-white'
												: 'border-border-control bg-surface')
									}
								>
									{i + 1}
									{item.flagged && ' ⚑'}
								</button>
							))}
						</div>
						<div className="mt-4 hidden space-y-3 border-t border-border-subtle pt-3 lg:block">
							<div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs text-text-secondary">
								<span className="inline-flex items-center gap-1.5">
									<span
										aria-hidden="true"
										className="size-3 rounded-xs border border-brand-default bg-brand-strong"
									/>
									{localize('Answered', 'Đã trả lời')}
								</span>
								<span className="inline-flex items-center gap-1.5">
									<span
										aria-hidden="true"
										className="size-3 rounded-xs border border-warning bg-warning-subtle"
									/>
									{localize('Flagged', 'Đánh dấu')}
								</span>
								<span className="inline-flex items-center gap-1.5">
									<span
										aria-hidden="true"
										className="size-3 rounded-xs border border-border-control bg-surface"
									/>
									{localize('Unanswered', 'Chưa làm')}
								</span>
							</div>
							<p className="type-small tabular-nums text-text-secondary">
								{total - unansweredCount}/{total} {localize('answered', 'đã làm')} ·{' '}
								{M.flaggedCount(state.flaggedQuestionIds.length)}
							</p>
						</div>
						{((quiz.passingScore > 0 && quiz.passingScore <= 100) ||
							quiz.examSettings) && (
							<div className="mt-4 hidden rounded-control border border-border-subtle bg-surface-subtle p-3 lg:block">
								<h3 className="mb-2 text-xs font-semibold text-text-primary">
									{localize('Attempt settings', 'Thiết lập lượt làm')}
								</h3>
								<ul className="space-y-1 text-xs text-text-secondary">
									{quiz.passingScore > 0 && quiz.passingScore <= 100 && (
										<li className="flex justify-between gap-2">
											<span>{localize('Passing score', 'Điểm đạt')}</span>
											<span className="font-mono font-semibold tabular-nums text-text-primary">
												{quiz.passingScore}%
											</span>
										</li>
									)}
									{quiz.examSettings?.maxAttempts != null && (
										<li className="flex justify-between gap-2">
											<span>
												{localize('Max attempts', 'Số lượt tối đa')}
											</span>
											<span className="font-mono font-semibold tabular-nums text-text-primary">
												{quiz.examSettings.maxAttempts}
											</span>
										</li>
									)}
									{quiz.examSettings && (
										<li className="flex justify-between gap-2">
											<span>
												{localize('Answer release', 'Công bố đáp án')}
											</span>
											<span className="font-medium text-text-primary">
												{quiz.examSettings.answerRelease === 'immediate'
													? localize('Immediate', 'Ngay khi nộp')
													: quiz.examSettings.answerRelease ===
														  'afterClose'
														? localize('After close', 'Sau khi đóng đề')
														: localize('Never', 'Không công bố')}
											</span>
										</li>
									)}
									{quiz.examSettings?.monitorFocus && (
										<li>
											{localize(
												'Full-screen focus monitoring',
												'Giám sát toàn màn hình',
											)}
										</li>
									)}
									{quiz.examSettings?.shuffleQuestions && (
										<li>{localize('Shuffled questions', 'Trộn câu hỏi')}</li>
									)}
									{quiz.examSettings?.shuffleAnswers && (
										<li>{localize('Shuffled answers', 'Trộn đáp án')}</li>
									)}
								</ul>
							</div>
						)}
						{assignment && (
							<Button
								className="mt-4 w-full"
								disabled={busy}
								onClick={handleSubmitClick}
							>
								{attempt.isPending ? M.submittingButton : M.submitButton}
							</Button>
						)}
					</aside>
				</div>
			</div>

			{!desktop && navigation}
			<ConfirmDialog
				open={state.confirmOpen}
				onOpenChange={(open) => dispatch({ type: 'setConfirmOpen', open })}
				title={M.confirmTitle}
				message={
					(unansweredCount === 0
						? M.confirmMessageFlagged(state.flaggedQuestionIds.length)
						: M.confirmMessageUnanswered(unansweredCount)) +
					(offline
						? localize(
								' Offline. Keep this tab open until submission is confirmed.',
								' Mất kết nối. Giữ tab này mở đến khi bài nộp được xác nhận.',
							)
						: '')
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
