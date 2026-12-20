import { useState } from 'react';
import { cn } from '@/lib/cn';
import { ARCADE_MESSAGES } from '../../configurations/messages.const';
import { fitsTwoUp } from '../../utils/board-draft';
import { resolveArcadeItemCopy } from '../../utils/item-presentation.utility';
import { AnswerTile, BoardFrame, type TileState } from './board-parts';
import type { BoardProps } from './index';

const M = ARCADE_MESSAGES.board;

export default function OddBoard({ item, busy, onCheck }: BoardProps) {
	const feedback = item.feedback ?? undefined;
	const [picked, setPicked] = useState<number>();
	const value = feedback?.answer[0] ?? picked;
	const locked = !!feedback;

	const state = (id: number): TileState => {
		if (!feedback) return id === value ? 'selected' : 'idle';
		if (id === value) return feedback.correct ? 'correct' : 'incorrect';
		return !feedback.correct && id === feedback.solution[0] ? 'solution' : 'idle';
	};
	const text = item.choices.find((choice) => choice.id === value)?.text;

	return (
		<BoardFrame
			game="odd"
			instruction={resolveArcadeItemCopy(item).instruction}
			hint={M.pickOne}
			locked={locked}
			busy={busy}
			complete={value !== undefined}
			status={text ? M.selected(text) : M.nothingSelected}
			onCheck={() => value !== undefined && onCheck([value])}
		>
			<div
				role="group"
				aria-label={M.choices}
				className={cn(
					'grid gap-3',
					fitsTwoUp(item.choices, 12) ? 'grid-cols-2' : 'sm:grid-cols-2',
				)}
			>
				{item.choices.map(({ id, text }) => (
					<AnswerTile
						key={id}
						state={state(id)}
						aria-pressed={locked ? undefined : id === value}
						disabled={locked}
						className="min-h-16 justify-center text-center type-h3 sm:min-h-20"
						onClick={() => setPicked(id)}
					>
						{text}
					</AnswerTile>
				))}
			</div>
		</BoardFrame>
	);
}
