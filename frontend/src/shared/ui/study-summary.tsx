import { Clock } from '@/shared/icons';
import { Progress } from './progress';

export function StudyTimer({
	seconds,
	label,
	format,
	className = '',
}: {
	seconds: number;
	label?: string;
	format?: (seconds: number) => string;
	className?: string;
}) {
	const duration = Math.max(0, Math.floor(seconds));
	return (
		<span
			role="timer"
			aria-label={label}
			className={
				'inline-flex items-center gap-2 whitespace-nowrap font-semibold tabular-nums ' +
				className
			}
		>
			<Clock aria-hidden="true" className="size-4" />
			{format
				? format(duration)
				: [Math.floor(duration / 60), duration % 60]
						.map((n) => String(n).padStart(2, '0'))
						.join(':')}
		</span>
	);
}

type Summary =
	| { released: false; message: string }
	| { released: true; correct: number; total: number; label: string };
export function ScoreSummary(props: Summary) {
	if (!props.released)
		return (
			<p role="status" className="flex items-center gap-2 text-text-secondary">
				<Clock aria-hidden="true" className="size-5 shrink-0" />
				{props.message}
			</p>
		);
	return (
		<div className="grid gap-3">
			<div className="flex flex-wrap items-baseline justify-between gap-2">
				<span>{props.label}</span>
				<strong className="type-h2 tabular-nums">
					{props.correct} / {props.total}
				</strong>
			</div>
			<Progress label={props.label} value={props.correct} max={props.total} />
		</div>
	);
}
