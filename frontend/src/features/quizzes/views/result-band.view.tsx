import { Mat } from '@/shared/ui/mat';
import { StudyMark } from '@/shared/icons/study-mark';
import { StudyBadge } from '@/shared/ui/study-badge';
import { cn } from '@/lib/cn';
import { formatDuration } from '@/lib/format';
import { QUIZ_RESULTS_MESSAGES as M } from '../configurations/messages.const';
import type { ResultResponse } from '../models/response/result.response';

export function ResultBandView({ result }: { result: ResultResponse }) {
	const time = (
		<span className="text-sm tabular-nums text-text-secondary">
			{M.timeTakenLabel(formatDuration(result.timeTaken))}
		</span>
	);
	if (result.scoreOnly) return <div className="grid gap-2"><strong>{M.scoreSummary(result.score, result.maxScore)}</strong>{time}</div>;
	if (result.answersRevealed !== true) return time;
	const threshold = result.quiz.passingScore;
	const graded = threshold > 0 && threshold <= 100 && result.maxScore > 0;
	const percent = Math.max(0, Math.min(result.passRate * 100, 100));
	const partialCount = result.resultAnswers.filter(
		(answer) => !answer.isCorrect && (answer.earnedPoints ?? 0) > 0,
	).length;
	const wrongCount = Math.max(0, result.incorrectAnswersCount - partialCount);
	return (
		<div className="space-y-5">
			<div className="flex flex-wrap items-center gap-4">
				{graded && result.isPassed && <Mat className="w-16 shrink-0 sm:w-28" />}
				<div className="space-y-1">
					<p
						className={cn(
							'text-sm font-semibold',
							!graded
								? 'text-text-secondary'
								: result.isPassed
									? 'text-success-foreground'
									: 'text-danger-foreground',
						)}
					>
						{!graded ? M.completed : result.isPassed ? M.passedBadge : M.failedBadge}
					</p>
					<div className="flex flex-wrap items-baseline gap-x-3 tabular-nums">
						{result.maxScore > 0 && (
							<strong className="font-display font-extrabold text-4xl tracking-tight text-text-primary sm:text-5xl">
								{M.passRate(result.passRate)}
							</strong>
						)}
						<StudyBadge kind="score">
							{M.scoreSummary(result.score, result.maxScore)}
						</StudyBadge>
					</div>
				</div>
				<div className="ms-auto">{time}</div>
			</div>
			{result.maxScore > 0 && (
				<div className="space-y-2">
					<div aria-hidden="true" className="relative h-3 rounded-full bg-surface-muted">
						<div
							className={cn(
								'h-full rounded-full motion-safe:transition-[width] motion-safe:duration-200',
								!graded
									? 'bg-brand-default'
									: result.isPassed
										? 'bg-success'
										: 'bg-danger',
							)}
							style={{ width: percent + '%' }}
						/>
						{graded && (
							<span
								className="absolute -top-1 h-5 w-0.5 -translate-x-1/2 bg-text-primary ring-1 ring-surface"
								style={{ left: threshold + '%' }}
							/>
						)}
					</div>
					{graded && (
						<p className="text-right text-sm font-medium text-text-secondary">
							{M.threshold(threshold)}
						</p>
					)}
				</div>
			)}
			<div className="flex flex-wrap gap-x-5 gap-y-2 text-sm font-medium tabular-nums">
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
			</div>
		</div>
	);
}
