import { Fragment } from 'react';
import { cn } from '@/lib/cn';
import { ARCADE_MESSAGES } from '../../configurations/messages.const';
import { describe } from '../../models/challenge.model';
import { fitsTwoUp, splitBlanks } from '../../utils/board-draft';
import { toChallenge } from '../../utils/session-state';
import { AnswerSlot, AnswerTile, BoardFrame, type TileState } from './board-parts';
import type { BoardProps } from './index';
import { useSlots } from './use-slots';

const M = ARCADE_MESSAGES.board;

export default function RecallBoard({ item, busy, onCheck }: BoardProps) {
	const feedback = item.feedback ?? undefined;
	const challenge = toChallenge(item);
	const slots = useSlots(item.slots, feedback?.answer);
	const blanks = splitBlanks(item.prompt, item.slots);

	// Spaces have a fixed meaning, so each one is marked against the shown solution.
	const slotState = (i: number): TileState =>
		!feedback
			? 'idle'
			: feedback.correct || feedback.answer[i] === feedback.solution[i]
				? 'correct'
				: 'incorrect';

	// After Check the spaces carry the verdict; the bank only points out a correct word left unused.
	const bankState = (id: number, used: boolean): TileState =>
		!feedback
			? used
				? 'selected'
				: 'idle'
			: feedback.solution.includes(id) && !feedback.answer.includes(id)
				? 'solution'
				: 'idle';

	const space = (i: number, inline: boolean) => (
		<AnswerSlot
			key={i}
			index={i}
			inline={inline}
			text={slots.values[i] >= 0 ? challenge.choices[slots.values[i]] : undefined}
			state={slotState(i)}
			target={slots.target === i}
			locked={slots.locked}
			onSelect={() => slots.select(i)}
		/>
	);

	return (
		<BoardFrame
			game="recall"
			locked={slots.locked}
			busy={busy}
			complete={slots.complete}
			status={
				slots.complete
					? describe(challenge, slots.values)
					: M.filled(slots.filled, item.slots)
			}
			canReset={slots.canReset}
			onReset={slots.reset}
			onCheck={() => onCheck(slots.values)}
		>
			{blanks ? (
				<p className="type-question leading-loose">
					{blanks.map((part, i) => (
						<Fragment key={i}>
							{part}
							{i < item.slots && space(i, true)}
						</Fragment>
					))}
				</p>
			) : (
				<div role="group" aria-label={M.answer} className="flex flex-wrap gap-2">
					{slots.values.map((_, i) => space(i, false))}
				</div>
			)}
			<p className="type-small font-semibold text-text-subtle">{M.choices}</p>
			<div
				role="group"
				aria-label={M.choices}
				className={cn(
					'grid gap-3',
					fitsTwoUp(item.choices, 16) ? 'grid-cols-2' : 'sm:grid-cols-2',
				)}
			>
				{item.choices.map(({ id, text }) => {
					const used = slots.values.includes(id);
					return (
						<AnswerTile
							key={id}
							state={bankState(id, used)}
							aria-pressed={feedback ? undefined : used}
							disabled={slots.locked || (!used && slots.target < 0)}
							onClick={() => slots.tap(id)}
						>
							{text}
						</AnswerTile>
					);
				})}
			</div>
		</BoardFrame>
	);
}
