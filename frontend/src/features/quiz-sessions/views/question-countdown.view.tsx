import { cn } from '@/lib/cn';
import { Clock } from '@/shared/icons';
import { Progress } from '@/shared/ui/progress';
import { QUIZ_SESSIONS_MESSAGES } from '../configurations/messages.const';

const LOW_TIME_SECONDS = 5;

export interface QuestionCountdownViewProps {
	remainingSeconds: number;
	timeLimitSeconds: number;
	className?: string;
}

export function QuestionCountdownView({
	remainingSeconds,
	timeLimitSeconds,
	className,
}: QuestionCountdownViewProps) {
	const isLow = remainingSeconds <= LOW_TIME_SECONDS;

	return (
		<div className={cn('space-y-1.5', className)}>
			<div
				className={cn(
					'flex items-center gap-1.5 text-sm font-semibold tabular-nums',
					isLow ? 'text-danger' : 'text-text-secondary',
				)}
			>
				<Clock className="h-4 w-4" aria-hidden="true" />
				<span aria-live={isLow ? 'polite' : 'off'}>
					{remainingSeconds > 0
						? QUIZ_SESSIONS_MESSAGES.countdown.secondsLeft(remainingSeconds)
						: QUIZ_SESSIONS_MESSAGES.countdown.timeUp}
				</span>
			</div>
			<Progress
				value={remainingSeconds}
				max={Math.max(1, timeLimitSeconds)}
				label={QUIZ_SESSIONS_MESSAGES.countdown.progressLabel}
			/>
		</div>
	);
}
