import { QuestionContent, QuestionMedia } from '@/shared/ui/question-content';
import { cn } from '@/lib/cn';
import { CheckCircle2, XCircle } from '@/shared/icons';
import { Badge } from '@/shared/ui/badge';
import { QUIZ_RESULTS_MESSAGES } from '../configurations/messages.const';
import type { QuestionResponse } from '../models/response/quiz.response';
import type { ResultAnswerResponse } from '../models/response/result.response';
import { parseSubmittedPayload } from '../utils/answer-input.utility';

export interface ResultQuestionReviewViewProps {
	studentName?: string;
	index: number;
	question: QuestionResponse;
	resultAnswer: ResultAnswerResponse | undefined;
}

/** One graded question: what the taker sent, the correct answer, and the points earned. */
export function ResultQuestionReviewView({
	studentName,
	index,
	question,
	resultAnswer,
}: ResultQuestionReviewViewProps) {
	const payload = parseSubmittedPayload(resultAnswer?.submittedPayload);
	const earned = resultAnswer?.earnedPoints ?? 0;
	const isPartial = Boolean(resultAnswer) && !resultAnswer?.isCorrect && earned > 0;

	return (
		<div className="space-y-2 rounded-lg border border-border-subtle p-4">
			<div className="flex flex-wrap items-start justify-between gap-2">
				<div className="min-w-0 max-w-full space-y-2 font-medium">
					<QuestionContent question={question} number={index + 1} />
					<QuestionMedia question={question} />
				</div>
				<div className="flex flex-wrap items-center gap-1.5">
					{!resultAnswer && (
						<Badge variant="secondary">{QUIZ_RESULTS_MESSAGES.unansweredTag}</Badge>
					)}
					{isPartial && (
						<Badge className="bg-warning-subtle text-warning-foreground hover:bg-warning-subtle">
							{QUIZ_RESULTS_MESSAGES.partialCreditTag}
						</Badge>
					)}
					<Badge variant="outline">
						{QUIZ_RESULTS_MESSAGES.earnedPoints(earned, question.points)}
					</Badge>
				</div>
			</div>

			<QuestionReviewBody
				studentName={studentName}
				question={question}
				payload={payload}
				answerId={resultAnswer?.answerId ?? null}
			/>

			{question.explanation && (
				<p className="text-xs text-text-muted">{question.explanation}</p>
			)}
		</div>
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
									'rounded-md border px-3 py-2 text-sm',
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
				<div className="space-y-1.5">
					{question.answers.map((answer) => {
						const isChosen = chosen.has(answer.id);
						return (
							<div
								key={answer.id}
								className={cn(
									'flex flex-wrap items-center justify-between gap-2 rounded-md border px-3 py-2 text-sm',
									answer.isCorrect
										? 'border-success bg-success-subtle text-success-foreground'
										: isChosen
											? 'border-danger bg-danger-subtle text-danger-foreground'
											: 'border-border-subtle bg-surface text-text-secondary',
								)}
							>
								<span className="flex min-w-0 items-center gap-2 wrap-anywhere">
									{answer.isCorrect ? (
										<CheckCircle2
											className="h-4 w-4 shrink-0"
											aria-hidden="true"
										/>
									) : isChosen ? (
										<XCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
									) : null}
									<span>{answer.text}</span>
								</span>
								<span className="text-xs font-medium">
									{isChosen
										? studentName
											? QUIZ_RESULTS_MESSAGES.studentAnswerTag(studentName)
											: QUIZ_RESULTS_MESSAGES.yourAnswerTag
										: answer.isCorrect
											? QUIZ_RESULTS_MESSAGES.correctAnswerTag
											: ''}
								</span>
							</div>
						);
					})}
				</div>
			);
		}
	}
}
