import { ChevronLeft } from '@/shared/icons';
import { Button } from '@/shared/ui/button';
import { cn } from '@/lib/cn';
import { ARCADE_MESSAGES as M } from '../configurations/messages.const';

interface Props {
	topic?: string;
	/** Turns in the current round, in order, and whether each one is checked. */
	turns: { position: number; checked: boolean }[];
	current: number;
	onExit: () => void;
}

export function SessionHeader({ topic, turns, current, onExit }: Props) {
	const answered = turns.filter((turn) => turn.checked).length;
	return (
		<header className="space-y-3">
			<div className="flex flex-wrap items-center justify-between gap-2">
				<Button variant="ghost" className="min-h-11" onClick={onExit}>
					<ChevronLeft aria-hidden="true" />
					{M.exit}
				</Button>
				<strong className="min-w-0 wrap-anywhere">{topic}</strong>
				<span aria-live="polite" className="type-numeric">
					{M.answered(answered, turns.length)}
				</span>
			</div>
			<SegmentedProgress turns={turns} current={current} />
		</header>
	);
}

export function SegmentedProgress({ turns, current }: Omit<Props, 'topic' | 'onExit'>) {
	return (
		<div className="flex gap-1" aria-hidden="true">
			{turns.map((turn) => (
				<span
					key={turn.position}
					className={cn(
						'h-1.5 flex-1 transition-colors duration-(--duration-fast) motion-reduce:transition-none',
						turn.checked
							? 'bg-brand-default'
							: turn.position === current
								? 'bg-text-default'
								: 'bg-border-default',
					)}
				/>
			))}
		</div>
	);
}
