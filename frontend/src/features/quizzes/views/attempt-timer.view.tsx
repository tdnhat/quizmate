import { type RefObject, useEffect, useRef, useState } from 'react';
import { cn } from '@/lib/cn';
import { formatDuration } from '@/lib/format';
import { StudyTimer } from '@/shared/ui/study-summary';
import { TAKE_QUIZ_MESSAGES as M } from '../configurations/messages.const';

const LOW_TIME_SECONDS = 60;
const TICK_MS = 1000;

export interface AttemptTimerViewProps {
	/** When the attempt started, in epoch milliseconds; read on every tick. */
	startedAtRef: RefObject<number>;
	/** Null for an untimed quiz, which counts up instead. */
	timeLimitSeconds: number | null;
	/** Called once when a timed quiz reaches zero. */
	onTimeUp: () => void;
	/** Applies amber warning styling for timed assignments. */
	isAssignment?: boolean;
}

/**
 * The attempt clock. It owns the one-second tick, so only the clock re-renders each second, not
 * the question and answers around it.
 */
export function AttemptTimerView({
	startedAtRef,
	timeLimitSeconds,
	onTimeUp,
	isAssignment = false,
}: AttemptTimerViewProps) {
	const [elapsedSeconds, setElapsedSeconds] = useState(0);
	const onTimeUpRef = useRef(onTimeUp);
	onTimeUpRef.current = onTimeUp;
	const firedRef = useRef(false);

	useEffect(() => {
		const timer = window.setInterval(() => {
			setElapsedSeconds(Math.floor((Date.now() - startedAtRef.current) / 1000));
		}, TICK_MS);
		return () => window.clearInterval(timer);
	}, [startedAtRef]);

	const remainingSeconds =
		timeLimitSeconds === null ? null : Math.max(0, timeLimitSeconds - elapsedSeconds);
	const isTimeUp = remainingSeconds === 0;
	useEffect(() => {
		if (!isTimeUp || firedRef.current) return;
		firedRef.current = true;
		onTimeUpRef.current();
	}, [isTimeUp]);

	const low = remainingSeconds !== null && remainingSeconds < LOW_TIME_SECONDS;
	return (
		<>
			<StudyTimer
				seconds={remainingSeconds ?? elapsedSeconds}
				format={(seconds) =>
					remainingSeconds === null
						? formatDuration(seconds)
						: M.timeLeft(formatDuration(seconds))
				}
				className={cn(
					'shrink-0 rounded-control px-2 py-2 font-mono text-xs tabular-nums sm:text-sm',
					low
						? 'bg-danger-subtle text-danger-foreground'
						: timeLimitSeconds !== null && isAssignment
							? 'bg-warning-subtle text-warning-foreground'
							: 'bg-brand-subtle text-brand-on-subtle',
				)}
			/>
			<span className="sr-only" aria-live="polite" aria-atomic="true">
				{remainingSeconds !== null &&
					remainingSeconds > 0 &&
					(low ? M.minuteWarning : M.minutesLeft(Math.ceil(remainingSeconds / 60)))}
			</span>
		</>
	);
}
