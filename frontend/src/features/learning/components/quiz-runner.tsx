import * as React from 'react';
import { ArrowDown, ArrowLeft, ArrowUp, CheckCircle2, Clock, Send } from 'lucide-react';
import { PRACTICE_DRAFT_KEY } from '@/shared/auth/token-storage';
import { QUESTION_TYPE_LABELS, getEnumLabel } from '@/shared/constants/enums';
import { cn } from '@/shared/lib/cn';
import { formatDuration } from '@/shared/lib/format';
import { Alert, Button, Card, ConfirmDialog, Input, Select } from '@/shared/ui';
import type {
	DraftAnswerEntry,
	SubmitResultPayload,
	TakeQuestionItem,
	TakeQuizPayload,
} from '../learning.types';

export interface QuizRunnerProps {
	quiz: TakeQuizPayload;
	source: SubmitResultPayload['source'];
	assignmentId?: number | null;
	timeLimitSeconds?: number | null;
	isSubmitting: boolean;
	submitError?: string | null;
	backLabel?: string;
	onBack: () => void;
	onSubmit: (payload: SubmitResultPayload) => void;
}

function isAnswered(question: TakeQuestionItem, entry: DraftAnswerEntry | undefined): boolean {
	if (!entry) return false;
	switch (question.questionType) {
		case 'SingleChoice':
		case 'TrueFalse':
			return entry.answerId !== undefined;
		case 'MultipleChoice':
			return (entry.selectedAnswerIds?.length ?? 0) > 0;
		case 'FillInTheBlank':
		case 'FillInBlank':
		case 'ShortAnswer':
			return Boolean(entry.textAnswer?.trim());
		case 'Matching':
			return (entry.matchingPairs?.filter((p) => p.matchedText).length ?? 0) > 0;
		case 'Ordering':
			return (entry.orderedAnswerIds?.length ?? 0) === question.answers.length;
		default:
			return false;
	}
}

/**
 * Shared Focused Quiz Runner (reused by 03.01-03.03 Solo Play & 06.22-06.24 Timed Assignment Take).
 * Uses `brand` tone (never success/danger) for selected answers during attempt.
 */
export function QuizRunner({
	quiz,
	source,
	assignmentId = null,
	timeLimitSeconds = null,
	isSubmitting,
	submitError,
	backLabel = 'Thoát',
	onBack,
	onSubmit,
}: QuizRunnerProps) {
	const draftStorageKey = `${PRACTICE_DRAFT_KEY}:${source}:${assignmentId ?? quiz.id}`;
	const submissionIdRef = React.useRef<string>(
		typeof crypto !== 'undefined' && 'randomUUID' in crypto
			? crypto.randomUUID()
			: `sub-${Date.now()}-${Math.random().toString(36).slice(2)}`,
	);

	const [answers, setAnswers] = React.useState<Record<number, DraftAnswerEntry>>(() => {
		try {
			const raw = window.sessionStorage.getItem(draftStorageKey);
			return raw ? (JSON.parse(raw) as Record<number, DraftAnswerEntry>) : {};
		} catch {
			return {};
		}
	});
	const [currentIndex, setCurrentIndex] = React.useState(0);
	const [elapsedSeconds, setElapsedSeconds] = React.useState(0);
	const [confirmSubmitOpen, setConfirmSubmitOpen] = React.useState(false);

	React.useEffect(() => {
		try {
			window.sessionStorage.setItem(draftStorageKey, JSON.stringify(answers));
		} catch {
			// Ignore session storage errors
		}
	}, [answers, draftStorageKey]);

	const buildPayload = React.useCallback((): SubmitResultPayload => {
		const resultAnswers = quiz.questions
			.map((question) => {
				const entry = answers[question.id];
				if (!entry || !isAnswered(question, entry)) return null;
				return {
					questionId: question.id,
					answerId: entry.answerId,
					selectedAnswerIds: entry.selectedAnswerIds,
					textAnswer: entry.textAnswer?.trim(),
					matchingPairs: entry.matchingPairs,
					orderedAnswerIds: entry.orderedAnswerIds,
				};
			})
			.filter((item): item is NonNullable<typeof item> => item !== null);

		return {
			quizId: quiz.id,
			publishedId: quiz.publishedId ?? null,
			source,
			assignmentId,
			timeTaken: elapsedSeconds,
			clientSubmissionId: submissionIdRef.current,
			resultAnswers,
		};
	}, [answers, assignmentId, elapsedSeconds, quiz.id, quiz.publishedId, quiz.questions, source]);

	const performSubmit = React.useCallback(() => {
		try {
			window.sessionStorage.removeItem(draftStorageKey);
		} catch {
			// Ignore
		}
		onSubmit(buildPayload());
	}, [buildPayload, draftStorageKey, onSubmit]);

	React.useEffect(() => {
		const timer = window.setInterval(() => {
			setElapsedSeconds((prev) => {
				const next = prev + 1;
				if (timeLimitSeconds && next >= timeLimitSeconds && !isSubmitting) {
					window.clearInterval(timer);
					performSubmit();
				}
				return next;
			});
		}, 1000);
		return () => window.clearInterval(timer);
	}, [isSubmitting, performSubmit, timeLimitSeconds]);

	const question = quiz.questions[currentIndex];
	const answeredCount = quiz.questions.filter((q) => isAnswered(q, answers[q.id])).length;
	const unansweredCount = quiz.questions.length - answeredCount;
	const remainingSeconds = timeLimitSeconds ? Math.max(0, timeLimitSeconds - elapsedSeconds) : null;

	const updateAnswer = (questionId: number, next: DraftAnswerEntry) => {
		setAnswers((prev) => ({ ...prev, [questionId]: next }));
	};

	const handleSubmitClick = () => {
		if (unansweredCount > 0) setConfirmSubmitOpen(true);
		else performSubmit();
	};

	if (!question) return null;

	const currentEntry = answers[question.id] ?? {};
	const matchChoices = Array.from(
		new Set(question.answers.map((a) => a.matchText).filter((t): t is string => Boolean(t))),
	);
	const orderedIds =
		currentEntry.orderedAnswerIds && currentEntry.orderedAnswerIds.length === question.answers.length
			? currentEntry.orderedAnswerIds
			: question.answers.map((a) => a.id);

	const moveOrderItem = (index: number, direction: -1 | 1) => {
		const target = index + direction;
		if (target < 0 || target >= orderedIds.length) return;
		const next = [...orderedIds];
		const temp = next[index]!;
		next[index] = next[target]!;
		next[target] = temp;
		updateAnswer(question.id, { orderedAnswerIds: next });
	};

	return (
		<div className="flex min-h-dvh flex-col bg-background-default">
			<header className="sticky top-0 z-30 border-b border-border-subtle bg-surface-default/95 backdrop-blur">
				<div className="mx-auto flex h-16 max-w-[1320px] items-center justify-between gap-3 px-4 md:h-16">
					<Button
						type="button"
						onClick={onBack}
						variant="ghost"
						size="sm"
						aria-label={backLabel}
						className="gap-1.5 px-0 text-text-subtle hover:text-text-default"
					>
						<ArrowLeft className="size-4" aria-hidden="true" />
						<span className="hidden sm:inline">{backLabel}</span>
					</Button>
					<p className="truncate font-display text-sm font-bold text-text-default md:text-base">
						{quiz.title}
					</p>
					<span
						className={cn(
							'inline-flex items-center gap-1.5 rounded-full border px-3 py-1 type-numeric text-xs font-bold',
							remainingSeconds !== null && remainingSeconds <= 60
								? 'border-danger-default/40 bg-danger-container text-on-danger-container'
								: 'border-brand-default/30 bg-brand-subtle text-on-brand-subtle',
						)}
					>
						<Clock className="size-3.5" aria-hidden="true" />
						{remainingSeconds !== null
							? formatDuration(remainingSeconds)
							: formatDuration(elapsedSeconds)}
					</span>
				</div>
			</header>

			<main className="mx-auto w-full grid max-w-[1320px] flex-1 content-start items-start gap-5 px-4 py-6 pb-24 md:px-6 lg:grid-cols-3 lg:gap-6">
				{submitError && (
					<Alert className="lg:col-span-3" tone="danger" title="Chưa nộp được bài">
						{submitError}
					</Alert>
				)}

				<aside className="min-w-0 space-y-3 lg:sticky lg:top-24 lg:order-last lg:max-h-[calc(100dvh-7rem)] lg:overflow-y-auto lg:rounded-md lg:border lg:border-border-subtle lg:bg-surface-default lg:p-5">
					<h2 className="type-h3 hidden lg:block">Danh sách câu hỏi</h2>
					<div className="flex flex-wrap items-center justify-between gap-2">
						<span className="type-caption text-text-subtle">
							Đã trả lời <strong className="type-numeric text-text-default">{answeredCount}/{quiz.questions.length}</strong> câu
						</span>
						<span className="type-caption text-text-muted">Đã lưu tạm trên thiết bị</span>
					</div>
					<div className="flex gap-2 overflow-x-auto pb-1 lg:grid lg:grid-cols-5 lg:overflow-visible">
						{quiz.questions.map((q, idx) => {
							const done = isAnswered(q, answers[q.id]);
							const active = idx === currentIndex;
							return (
								<button
									key={q.id}
									aria-current={active ? "step" : undefined}
									aria-label={"Câu " + (idx + 1) + (done ? ", đã trả lời" : "")}
									type="button"
									onClick={() => setCurrentIndex(idx)}
									className={cn(
										'flex h-10 w-10 shrink-0 lg:w-full items-center justify-center rounded-control border type-numeric text-sm font-semibold transition-colors cursor-pointer',
										active
											? 'border-brand-default bg-brand-default text-white'
											: done
												? 'border-brand-default/40 bg-brand-subtle text-on-brand-subtle'
												: 'border-border-control bg-surface-default text-text-subtle hover:bg-surface-subtle',
									)}
								>
									{idx + 1}
								</button>
							);
						})}
					</div>
					<progress aria-label="Tiến độ làm bài" className="block h-1.5 w-full accent-brand-default" value={answeredCount} max={quiz.questions.length} />
				</aside>
				<div className="min-w-0 space-y-5 lg:col-span-2">
					<Card className="space-y-5 p-5 md:p-7">
						<div className="flex flex-wrap items-center justify-between gap-2 text-xs">
							<span className="type-numeric rounded-full bg-brand-subtle px-2.5 py-1 font-semibold text-on-brand-subtle">
								Câu {currentIndex + 1} / {quiz.questions.length}
							</span>
							<span className="font-medium text-text-muted">
								{getEnumLabel(QUESTION_TYPE_LABELS, question.questionType)} · {question.points} điểm
							</span>
						</div>

						<h1 className="type-question text-text-default">{question.text}</h1>

						{(question.questionType === 'SingleChoice' || question.questionType === 'TrueFalse') && (
							<div className="space-y-2.5" role="radiogroup" aria-label={`Đáp án câu ${currentIndex + 1}`}>
								{question.answers.map((opt, idx) => {
									const selected = currentEntry.answerId === opt.id;
									return (
										<label
											key={opt.id}
											className={cn(
												'flex min-h-[52px] cursor-pointer items-center gap-3 rounded-control border px-4 py-3 transition-colors',
												selected
													? 'border-brand-default bg-brand-subtle/60 ring-1 ring-brand-default/25'
													: 'border-border-control bg-surface-default hover:bg-surface-subtle',
											)}
										>
											<input
												type="radio"
												name={`q-${question.id}`}
												checked={selected}
												onChange={() => updateAnswer(question.id, { answerId: opt.id })}
												className="size-4 accent-brand-default"
											/>
											<span className="type-numeric text-xs font-bold text-text-muted">
												{String.fromCharCode(65 + idx)}.
											</span>
											<span className="text-sm font-medium text-text-default">{opt.text}</span>
										</label>
									);
								})}
							</div>
						)}

						{question.questionType === 'MultipleChoice' && (
							<div className="space-y-2.5">
								<p className="type-caption text-text-muted">Chọn một hoặc nhiều đáp án đúng</p>
								{question.answers.map((opt) => {
									const selectedIds = currentEntry.selectedAnswerIds ?? [];
									const checked = selectedIds.includes(opt.id);
									return (
										<label
											key={opt.id}
											className={cn(
												'flex min-h-[52px] cursor-pointer items-center gap-3 rounded-control border px-4 py-3 transition-colors',
												checked
													? 'border-brand-default bg-brand-subtle/60 ring-1 ring-brand-default/25'
													: 'border-border-control bg-surface-default hover:bg-surface-subtle',
											)}
										>
											<input
												type="checkbox"
												checked={checked}
												onChange={() => {
													const next = checked
														? selectedIds.filter((id) => id !== opt.id)
														: [...selectedIds, opt.id];
													updateAnswer(question.id, { selectedAnswerIds: next });
												}}
												className="size-4 accent-brand-default"
											/>
											<span className="text-sm font-medium text-text-default">{opt.text}</span>
										</label>
									);
								})}
							</div>
						)}

						{(['FillInTheBlank', 'FillInBlank', 'ShortAnswer'].includes(question.questionType)) && (
							<Input
								aria-label="Nhập câu trả lời"
								value={currentEntry.textAnswer ?? ''}
								onChange={(e) => updateAnswer(question.id, { textAnswer: e.target.value })}
								placeholder="Nhập đáp án của bạn..."
							/>
						)}

						{question.questionType === 'Matching' && (
							<div className="space-y-3">
								{question.answers.map((opt) => {
									const currentPairs = currentEntry.matchingPairs ?? [];
									const matched = currentPairs.find((p) => p.answerId === opt.id)?.matchedText ?? '';
									return (
										<div key={opt.id} className="grid grid-cols-1 items-center gap-2 sm:grid-cols-2">
											<div className="rounded-control border border-border-subtle bg-surface-subtle px-3.5 py-2.5 text-sm font-medium text-text-default">
												{opt.text}
											</div>
											<Select
												aria-label={`Ghép với ${opt.text}`}
												value={matched}
												onChange={(e) => {
													const others = currentPairs.filter((p) => p.answerId !== opt.id);
													const next = e.target.value
														? [...others, { answerId: opt.id, matchedText: e.target.value }]
														: others;
													updateAnswer(question.id, { matchingPairs: next });
												}}
											>
												<option value="">Chọn đáp án ghép nối</option>
												{matchChoices.map((choice) => (
													<option key={choice} value={choice}>
														{choice}
													</option>
												))}
											</Select>
										</div>
									);
								})}
							</div>
						)}

						{question.questionType === 'Ordering' && (
							<div className="space-y-2">
								<p className="type-caption text-text-muted">Dùng nút di chuyển để sắp xếp đúng thứ tự</p>
								{orderedIds.map((id, idx) => {
									const opt = question.answers.find((a) => a.id === id);
									if (!opt) return null;
									return (
										<div
											key={id}
											className="flex items-center justify-between gap-3 rounded-control border border-border-control bg-surface-default px-3.5 py-2.5"
										>
											<div className="flex items-center gap-3 min-w-0">
												<span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-brand-subtle type-numeric text-xs font-bold text-on-brand-subtle">
													{idx + 1}
												</span>
												<span className="text-sm font-medium text-text-default">{opt.text}</span>
											</div>
											<div className="flex items-center gap-1 shrink-0">
												<Button
													variant="ghost"
													size="sm"
													disabled={idx === 0}
													aria-label={`Chuyển lên mục ${idx + 1}`}
													onClick={() => moveOrderItem(idx, -1)}
												>
													<ArrowUp className="size-4" />
												</Button>
												<Button
													variant="ghost"
													size="sm"
													disabled={idx === orderedIds.length - 1}
													aria-label={`Chuyển xuống mục ${idx + 1}`}
													onClick={() => moveOrderItem(idx, 1)}
												>
													<ArrowDown className="size-4" />
												</Button>
											</div>
										</div>
									);
								})}
							</div>
						)}
					</Card>

					<div className="flex flex-wrap items-center justify-between gap-3">
						<Button
							variant="secondary"
							disabled={currentIndex === 0}
							onClick={() => setCurrentIndex((prev) => Math.max(0, prev - 1))}
						>
							Câu trước
						</Button>
						<div className="flex items-center gap-2">
							{currentIndex < quiz.questions.length - 1 ? (
								<Button
									variant="primary"
									onClick={() => setCurrentIndex((prev) => Math.min(quiz.questions.length - 1, prev + 1))}
								>
									Câu tiếp theo
								</Button>
							) : (
								<Button variant="primary" onClick={handleSubmitClick} isLoading={isSubmitting}>
									<Send className="size-4" aria-hidden="true" />
									<span>Nộp bài</span>
								</Button>
							)}
						</div>
					</div>
					{currentIndex < quiz.questions.length - 1 && answeredCount === quiz.questions.length && (
						<div className="flex justify-end">
							<Button variant="secondary" onClick={handleSubmitClick} isLoading={isSubmitting}>
								<CheckCircle2 className="size-4 text-brand-strong" aria-hidden="true" />
								<span>Nộp bài sớm</span>
							</Button>
						</div>
					)}
				</div>
			</main>

			<ConfirmDialog
				open={confirmSubmitOpen}
				onOpenChange={setConfirmSubmitOpen}
				title="Nộp bài khi còn câu chưa trả lời?"
				description={`Bạn vẫn còn ${unansweredCount} câu chưa trả lời. Các câu bỏ trống sẽ tính 0 điểm.`}
				confirmLabel="Vẫn nộp bài"
				isLoading={isSubmitting}
				onConfirm={() => {
					setConfirmSubmitOpen(false);
					performSubmit();
				}}
			/>
		</div>
	);
}
