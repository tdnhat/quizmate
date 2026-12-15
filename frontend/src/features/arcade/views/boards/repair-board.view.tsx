import { useState } from 'react';
import { ARCADE_MESSAGES } from '../../configurations/messages.const';
import { describe } from '../../models/challenge.model';
import { toChallenge } from '../../utils/session-state';
import { AnswerTile, BoardFrame, type TileState } from './board-parts';
import type { BoardProps } from './index';

const M = ARCADE_MESSAGES.board;

export default function RepairBoard({ item, busy, onCheck }: BoardProps) {
	const feedback = item.feedback ?? undefined;
	const challenge = toChallenge(item);
	const [draft, setDraft] = useState<{ step?: number; fix?: number }>({});
	const locked = !!feedback;
	const step = feedback?.answer[0] ?? draft.step;
	const fix = feedback?.answer[1] ?? draft.fix;

	// The step and its replacement are marked separately so the learner sees which part slipped.
	// A replacement for the wrong step is not judged: it fixed nothing.
	const mark = (part: 0 | 1, value: number, chosen?: number): TileState => {
		if (!feedback) return value === chosen ? 'selected' : 'idle';
		if (part === 1 && feedback.answer[0] !== feedback.solution[0])
			return value === chosen ? 'selected' : 'idle';
		const right = feedback.solution[part];
		if (value === chosen) return value === right ? 'correct' : 'incorrect';
		return value === right ? 'solution' : 'idle';
	};

	return (
		<BoardFrame
			game="repair"
			hint={step === undefined ? M.pickStep : M.pickFix}
			locked={locked}
			busy={busy}
			complete={step !== undefined && fix !== undefined}
			status={
				step === undefined
					? M.nothingSelected
					: fix === undefined
						? M.selected(M.step(step + 1))
						: describe(challenge, [step, fix])
			}
			canReset={!locked && step !== undefined}
			onReset={() => setDraft({})}
			onCheck={() => step !== undefined && fix !== undefined && onCheck([step, fix])}
		>
			<h2 className="type-h3">{M.steps}</h2>
			<div role="group" aria-label={M.steps} className="grid gap-2">
				{item.steps.map((text, i) => (
					<AnswerTile
						key={i}
						state={mark(0, i, step)}
						stateLabel={
							feedback && i === feedback.solution[0] && i !== step
								? M.states.stepToFix
								: undefined
						}
						aria-pressed={locked ? undefined : i === step}
						disabled={locked}
						lead={<span className="type-numeric w-6 shrink-0">{i + 1}</span>}
						onClick={() => i !== step && setDraft({ step: i })}
					>
						{text}
					</AnswerTile>
				))}
			</div>
			{step !== undefined && (
				<div className="space-y-3 border-t border-border-default pt-4">
					<h2 className="type-h3">{M.replaceStep(step + 1)}</h2>
					<div role="group" aria-label={M.choices} className="grid gap-3 sm:grid-cols-2">
						{item.choices.map(({ id, text }) => (
							<AnswerTile
								key={id}
								state={mark(1, id, fix)}
								aria-pressed={locked ? undefined : id === fix}
								disabled={locked}
								onClick={() => setDraft({ step, fix: id })}
							>
								{text}
							</AnswerTile>
						))}
					</div>
				</div>
			)}
		</BoardFrame>
	);
}
