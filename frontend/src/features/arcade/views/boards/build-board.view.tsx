import { CheckCircle2, XCircle } from '@/shared/icons';
import { cn } from '@/lib/cn';
import { ARCADE_MESSAGES } from '../../configurations/messages.const';
import { describe } from '../../models/challenge.model';
import { dragTile } from '../../utils/board-draft';
import { toChallenge } from '../../utils/session-state';
import { AnswerSlot, AnswerTile, BoardFrame } from './board-parts';
import type { BoardProps } from './index';
import { useSlots } from './use-slots';

const M = ARCADE_MESSAGES.board;

export default function BuildBoard({ item, busy, onCheck }: BoardProps) {
	const feedback = item.feedback ?? undefined;
	const challenge = toChallenge(item);
	const slots = useSlots(item.slots, feedback?.answer);
	// Several orders can be right, so the whole answer is marked rather than each space.
	const state = !feedback ? 'idle' : feedback.correct ? 'correct' : 'incorrect';

	return (
		<BoardFrame
			game="build"
			locked={slots.locked}
			busy={busy}
			complete={slots.complete}
			status={
				slots.complete
					? describe(challenge, slots.values)
					: M.filled(slots.filled, item.slots)
			}
			canUndo={slots.canUndo}
			canReset={slots.canReset}
			onUndo={slots.undo}
			onReset={slots.reset}
			onCheck={() => onCheck(slots.values)}
		>
			<div className="space-y-2">
				<div role="group" aria-label={M.answer} className="flex flex-wrap gap-2">
					{slots.values.map((id, i) => (
						<AnswerSlot
							key={i}
							index={i}
							text={id >= 0 ? challenge.choices[id] : undefined}
							state={state}
							target={slots.target === i}
							locked={slots.locked}
							onSelect={() => slots.select(i)}
							onDropTile={
								busy || slots.locked ? undefined : (tile) => slots.drop(tile, i)
							}
						/>
					))}
				</div>
				{feedback && (
					<p
						className={cn(
							'type-small flex items-center gap-1 font-semibold',
							feedback.correct ? 'text-success-default' : 'text-danger-default',
						)}
					>
						{feedback.correct ? (
							<CheckCircle2 aria-hidden="true" className="size-4" />
						) : (
							<XCircle aria-hidden="true" className="size-4" />
						)}
						{feedback.correct ? M.states.correct : M.states.incorrect}
					</p>
				)}
			</div>
			<p className="type-small font-semibold text-text-subtle">{M.choices}</p>
			<div role="group" aria-label={M.choices} className="flex flex-wrap gap-3">
				{item.choices.map(({ id, text }) => {
					const used = slots.values.includes(id);
					return (
						<AnswerTile
							key={id}
							// After Check the spaces carry the verdict, so the bank goes quiet.
							state={used && !feedback ? 'selected' : 'idle'}
							aria-pressed={feedback ? undefined : used}
							disabled={slots.locked || (!used && slots.target < 0)}
							className="justify-center"
							onClick={() => slots.tap(id)}
							{...(!busy && !slots.locked && !used ? dragTile(id) : {})}
						>
							{text}
						</AnswerTile>
					);
				})}
			</div>
		</BoardFrame>
	);
}
