import { ChevronLeft } from '@/shared/icons';
import { Button } from '@/shared/ui/button';
import { cn } from '@/lib/cn';
import { ARCADE_MESSAGES as M } from '../configurations/messages.const';

interface Props {
	topic?: string;
	retry: boolean;
	/** Turns in the current round, in order, and whether each one is checked. */
	turns: { position: number; checked: boolean }[];
	current: number;
	onExit: () => void;
}

export function SessionHeader({ topic, turns, current, onExit, retry }: Props) {
	const answered = turns.filter((turn) => turn.checked).length;
	return (
		<header className="sticky top-0 z-20 border-b border-border-default bg-background-default">
			<div className="mx-auto max-w-3xl space-y-2 px-4 pt-2 pb-3 md:px-8">
				<div className="flex items-center gap-2">
					<Button
						variant="secondary"
						className="-ml-2 min-h-11 shrink-0 px-2"
						onClick={onExit}
					>
						<ChevronLeft aria-hidden="true" />
						{M.exit}
					</Button>
					{retry && (
						<span className="type-small shrink-0 rounded-control bg-brand-subtle px-2 py-1 text-brand-on-subtle">
							{M.round.retry}
						</span>
					)}
					<strong className="min-w-0 flex-1 truncate text-center" title={topic}>
						{topic}
					</strong>
					{/* Phones show 3/8; the full phrase is still read out. */}
					<span aria-live="polite" className="type-numeric shrink-0">
						<span className="max-sm:sr-only">{M.answered(answered, turns.length)}</span>
						<span aria-hidden="true" className="sm:hidden">
							{answered}/{turns.length}
						</span>
					</span>
				</div>
				<SegmentedProgress turns={turns} current={current} />
			</div>
		</header>
	);
}

export function SegmentedProgress({ turns, current }: Pick<Props, 'turns' | 'current'>) {
	return (
		<div className="flex gap-1" aria-hidden="true">
			{turns.map((turn) => (
				<span
					key={turn.position}
					className={cn(
						'h-3 min-w-0 flex-1 rounded-full transition-colors duration-(--duration-fast) motion-reduce:transition-none',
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
