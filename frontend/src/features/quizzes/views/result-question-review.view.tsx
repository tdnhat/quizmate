import { localize } from '@/lib/language';
import { QuestionContent, QuestionMedia } from '@/shared/ui/question-content';
import { cn } from '@/lib/cn';
import { Sparkles } from '@/shared/icons';
import { Button } from '@/shared/ui/button';
import { ReviewedOption } from '@/shared/ui/answer-option';
import { StudyMark } from '@/shared/icons/study-mark';
import { QUIZ_RESULTS_MESSAGES } from '../configurations/messages.const';
import type { QuestionResponse } from '../models/response/quiz.response';
import type { ResultAnswerResponse } from '../models/response/result.response';
import { formatAnswerText, parseSubmittedPayload } from '../utils/answer-input.utility';

export interface ResultQuestionReviewViewProps {
	studentName?: string;
	adminView?: boolean;
	onAsk?: () => void;
	index: number;
	question: QuestionResponse;
	resultAnswer: ResultAnswerResponse | undefined;
}

/** One graded question: what the taker sent, the correct answer, and the points earned. */
export function ResultQuestionReviewView({
	studentName,
	adminView,
	onAsk,
	index,
	question,
	resultAnswer,
}: ResultQuestionReviewViewProps) {
	const payload = parseSubmittedPayload(resultAnswer?.submittedPayload);
	const earned = resultAnswer?.earnedPoints ?? 0;
	const isPartial = Boolean(resultAnswer) && !resultAnswer?.isCorrect && earned > 0;

	const outcome = !resultAnswer
		? null
		: isPartial
			? 'partial'
			: resultAnswer.isCorrect
				? 'correct'
				: 'wrong';
	const labels = QUIZ_RESULTS_MESSAGES;
	const outcomeLabel = !outcome
		? labels.unansweredTag
		: outcome === 'partial'
			? labels.partialCreditTag
			: outcome === 'correct'
				? labels.correctAnswerTag
				: labels.wrongAnswerTag;
	const outcomePill = cn(
		'inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold',
		outcome === 'correct' && 'bg-success-subtle text-success-foreground',
		outcome === 'wrong' && 'bg-danger-subtle text-danger-foreground',
		outcome === 'partial' && 'bg-warning-subtle text-warning-foreground',
		!outcome && 'bg-surface-subtle text-text-secondary',
	);
	return (
		<article
			className={cn(
				'space-y-3 rounded-container border bg-surface p-5',
				outcome === 'wrong' && 'border-danger/30',
			)}
		>
			<header className="flex flex-wrap items-center justify-between gap-2 text-sm font-bold">
				{adminView ? (
					<>
						<span className="font-semibold text-brand-strong">
							{localize('Question', 'Câu')} {String(index + 1).padStart(2, '0')} ·{' '}
							<span className="font-mono">{question.questionType}</span>
						</span>
						<div className="flex flex-wrap items-center gap-2">
							{resultAnswer?.earnedPoints != null && (
								<span className="font-mono text-xs font-semibold tabular-nums text-text-secondary">
									{labels.earnedPoints(
										resultAnswer.earnedPoints,
										question.points,
									)}
								</span>
							)}
							<span className={outcomePill}>{outcomeLabel}</span>
						</div>
					</>
				) : (
					<>
						<span
							className={
								studentName
									? outcomePill
									: cn(
											'inline-flex items-center gap-2',
											outcome === 'correct' && 'text-success-foreground',
											outcome === 'wrong' && 'text-danger-foreground',
											outcome === 'partial' && 'text-warning-foreground',
										)
							}
						>
							{studentName && (
								<>
									{localize('Question', 'Câu')}{' '}
									{String(index + 1).padStart(2, '0')} ·{' '}
								</>
							)}
							{!studentName && outcome && (
								<StudyMark kind={outcome} className="size-5" />
							)}
							{outcomeLabel}
							{studentName && <> ({labels.earnedPoints(earned, question.points)})</>}
						</span>
						<span
							className={cn(
								'tabular-nums text-text-secondary',
								studentName && 'font-mono text-xs',
							)}
						>
							{studentName
								? question.questionType
								: labels.earnedPoints(earned, question.points)}
						</span>
					</>
				)}
				{onAsk && (
					<Button type="button" variant="secondary" size="sm" onClick={onAsk}>
						<Sparkles className="size-3.5" aria-hidden="true" />
						{localize('Ask AI', 'Hỏi gia sư AI')}
					</Button>
				)}
			</header>
			<div className="space-y-2 font-semibold wrap-anywhere">
				<QuestionContent
					question={question}
					number={studentName || adminView ? undefined : index + 1}
				/>
				<QuestionMedia question={question} />
			</div>
			<QuestionReviewBody
				studentName={studentName}
				question={question}
				payload={payload}
				answerId={resultAnswer?.answerId ?? null}
			/>

			{question.explanation && (
				<p className="rounded-control bg-surface-subtle p-3 text-sm text-text-secondary wrap-anywhere">
					{question.explanation}
				</p>
			)}
		</article>
	);
}

function QuestionReviewBody({
	studentName,
	question,
	payload,
	answerId,
}: {
	studentName?: string;
	question: QuestionResponse;
	payload: ReturnType<typeof parseSubmittedPayload>;
	answerId: number | null;
}) {
	switch (question.questionType) {
		case 'FillInTheBlank':
			return (
				<div className="space-y-1 text-sm">
					{payload.text !== null && (
						<p className="text-text-primary">
							{(studentName
								? QUIZ_RESULTS_MESSAGES.studentTextAnswer(studentName)
								: QUIZ_RESULTS_MESSAGES.yourTextAnswer)(payload.text)}
						</p>
					)}
					<p className="text-success-foreground">
						{QUIZ_RESULTS_MESSAGES.acceptedAnswers(
							question.answers
								.filter((answer) => answer.isCorrect)
								.map((answer) => answer.text)
								.join(', '),
						)}
					</p>
				</div>
			);

		case 'Matching': {
			const submitted = new Map(
				payload.pairs.map((pair) => [pair.answerId, pair.matchedText]),
			);
			return (
				<ul className="space-y-1.5">
					{question.answers.map((answer) => {
						const mine = submitted.get(answer.id);
						const correct =
							(mine ?? '').trim().toLowerCase() ===
							(answer.matchText ?? '').trim().toLowerCase();
						return (
							<li
								key={answer.id}
								className={cn(
									'border-s-2 px-3 py-2 text-sm',
									correct
										? 'border-success bg-success-subtle text-success-foreground'
										: 'border-danger bg-danger-subtle text-danger-foreground',
								)}
							>
								<p className="font-medium">{answer.text}</p>
								{mine !== undefined && (
									<p className="text-xs">
										{(studentName
											? QUIZ_RESULTS_MESSAGES.studentMatch(studentName)
											: QUIZ_RESULTS_MESSAGES.yourMatch)(mine)}
									</p>
								)}
								{!correct && (
									<p className="text-xs">
										{QUIZ_RESULTS_MESSAGES.correctMatch(answer.matchText ?? '')}
									</p>
								)}
							</li>
						);
					})}
				</ul>
			);
		}

		case 'Ordering': {
			const byId = new Map(question.answers.map((answer) => [answer.id, answer]));
			const correctOrder = [...question.answers].sort(
				(a, b) => (a.orderIndex ?? 0) - (b.orderIndex ?? 0),
			);
			return (
				<div className="grid grid-cols-1 gap-3 text-sm sm:grid-cols-2">
					{payload.orderedAnswerIds.length > 0 && (
						<div>
							<p className="mb-1 text-xs font-medium text-text-muted">
								{studentName
									? QUIZ_RESULTS_MESSAGES.studentOrderTitle(studentName)
									: QUIZ_RESULTS_MESSAGES.yourOrderTitle}
							</p>
							<ol className="list-decimal space-y-1 pl-5">
								{payload.orderedAnswerIds.map((id, idx) => (
									<li
										key={id}
										className={
											correctOrder[idx]?.id === id
												? 'text-success-foreground'
												: 'text-danger-foreground'
										}
									>
										{byId.get(id)?.text}
									</li>
								))}
							</ol>
						</div>
					)}
					<div>
						<p className="mb-1 text-xs font-medium text-text-muted">
							{QUIZ_RESULTS_MESSAGES.correctOrderTitle}
						</p>
						<ol className="list-decimal space-y-1 pl-5 text-text-primary">
							{correctOrder.map((answer) => (
								<li key={answer.id}>{answer.text}</li>
							))}
						</ol>
					</div>
				</div>
			);
		}

		default: {
			const chosen = new Set(
				payload.selectedAnswerIds.length > 0
					? payload.selectedAnswerIds
					: answerId !== null
						? [answerId]
						: [],
			);
			return (
				<div className="grid gap-2 sm:grid-cols-2">
					{question.answers.map((answer) => (
						<ReviewedOption
							key={answer.id}
							text={formatAnswerText(question.questionType, answer.text)}
							selected={chosen.has(answer.id)}
							correct={answer.isCorrect}
							correctLabel={QUIZ_RESULTS_MESSAGES.correctAnswerTag}
							wrongLabel={QUIZ_RESULTS_MESSAGES.wrongAnswerTag}
							selectionLabel={
								studentName
									? QUIZ_RESULTS_MESSAGES.studentAnswerTag(studentName)
									: QUIZ_RESULTS_MESSAGES.yourAnswerTag
							}
						/>
					))}
				</div>
			);
		}
	}
}
