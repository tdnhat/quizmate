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
	const clock = [Math.floor(remainingSeconds / 60), remainingSeconds % 60]
		.map((part) => String(part).padStart(2, '0'))
		.join(':');
	const isLow = remainingSeconds < LOW_TIME_SECONDS;

	return (
		<div className={cn('space-y-1.5', className)}>
			<div
				className={cn(
					'inline-flex items-center gap-1.5 rounded-pill px-3 py-1 font-mono text-sm font-bold tabular-nums lg:text-base',
					isLow
						? 'bg-danger-subtle text-danger-foreground'
						: 'bg-warning-subtle text-warning-foreground',
				)}
			>
				<Clock className="h-4 w-4 shrink-0" aria-hidden="true" />
				<span aria-live={isLow ? 'polite' : 'off'}>
					{remainingSeconds > 0 ? (
						<>
							<span aria-hidden="true">{clock}</span>
							<span className="sr-only">
								{QUIZ_SESSIONS_MESSAGES.countdown.secondsLeft(remainingSeconds)}
							</span>
						</>
					) : (
						QUIZ_SESSIONS_MESSAGES.countdown.timeUp
					)}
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
