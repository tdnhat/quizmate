import { StudyMark } from '@/shared/icons/study-mark';
import { cn } from '@/lib/cn';
import { localize } from '@/lib/language';
import { formatPoints, formatDuration } from '@/lib/format';
import { QUIZ_RESULTS_MESSAGES as M } from '../configurations/messages.const';
import type { ResultResponse } from '../models/response/result.response';

export function ResultBandView({ result }: { result: ResultResponse }) {
	const time = (
		<span className="font-mono text-sm tabular-nums text-text-secondary">
			{M.timeTakenLabel(formatDuration(result.timeTaken))}
		</span>
	);
	if (result.scoreOnly)
		return (
			<div className="grid gap-2">
				<strong className="font-mono tabular-nums">
					{M.scoreSummary(result.score, result.maxScore)}
				</strong>
				{time}
				<p
					role="status"
					className="w-fit rounded-control bg-brand-subtle px-3 py-1.5 text-xs font-medium text-brand-on-subtle"
				>
					{localize(
						'Only your total score is shown for this attempt.',
						'Lượt làm này chỉ hiển thị tổng điểm.',
					)}
				</p>
			</div>
		);
	if (result.answersRevealed !== true)
		return (
			<div className="grid gap-2">
				{time}
				<span
					role="status"
					className="inline-flex w-fit items-center rounded-full border border-attention-default/30 bg-warning-subtle px-3 py-1 text-xs font-semibold text-warning-foreground"
				>
					{M.answersHiddenTitle}
				</span>
			</div>
		);
	const threshold = result.quiz.passingScore;
	const graded = threshold > 0 && threshold <= 100 && result.maxScore > 0;
	const percent = Math.max(0, Math.min(result.passRate * 100, 100));
	const partialCount = result.resultAnswers.filter(
		(answer) => !answer.isCorrect && (answer.earnedPoints ?? 0) > 0,
	).length;
	const wrongCount = Math.max(0, result.incorrectAnswersCount - partialCount);
	return (
		<div className="flex min-w-0 flex-col items-center gap-4 text-center sm:flex-row sm:text-left">
			<div
				className={cn(
					'grid size-28 shrink-0 place-items-center rounded-full bg-surface-muted lg:size-36',
					!graded
						? 'text-brand-strong'
						: result.isPassed
							? 'text-success'
							: 'text-danger',
				)}
				style={{
					backgroundImage: `conic-gradient(currentColor ${percent}%,transparent 0)`,
				}}
			>
				<div className="flex size-[84%] flex-col items-center justify-center rounded-full bg-surface">
					<strong className="type-h1 font-mono tabular-nums">
						{formatPoints(result.score)}
					</strong>
					<span className="type-caption font-mono tabular-nums text-text-secondary">
						/ {formatPoints(result.maxScore)}
					</span>
				</div>
			</div>
			<div className="min-w-0 space-y-2">
				<span
					className={cn(
						'type-caption rounded-full px-3 py-1',
						!graded
							? 'bg-brand-subtle'
							: result.isPassed
								? 'bg-success-subtle text-success-foreground'
								: 'bg-danger-subtle text-danger-foreground',
					)}
				>
					{!graded ? M.completed : result.isPassed ? M.passedBadge : M.failedBadge} ·{' '}
					{M.passRate(result.passRate)}
				</span>
				<h2 className="type-h2 wrap-anywhere lg:type-h1">{result.quiz.title}</h2>
				<div className="flex flex-wrap items-center gap-2 text-sm max-sm:justify-center">
					<span className="inline-flex items-center gap-1 text-success-foreground">
						<StudyMark kind="correct" className="size-5" />
						{M.correctCount(result.correctAnswersCount)}
					</span>
					{partialCount > 0 && (
						<span className="inline-flex items-center gap-1 text-brand-on-subtle">
							<StudyMark kind="partial" className="size-5" />
							{M.partialCount(partialCount)}
						</span>
					)}
					<span className="inline-flex items-center gap-1 text-danger-foreground">
						<StudyMark kind="wrong" className="size-5" />
						{M.incorrectCount(wrongCount)}
					</span>
					<span className="text-text-secondary">
						{M.unansweredCount(result.unansweredCount)}
					</span>
					{time}
					{graded && <span className="type-caption">{M.threshold(threshold)}</span>}
				</div>
			</div>
		</div>
	);
}
