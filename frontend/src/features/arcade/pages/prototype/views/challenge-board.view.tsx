import { useState } from 'react';
import { Check, RotateCcw, X } from '@/shared/icons';
import { Button } from '@/shared/ui/button';
import { cn } from '@/lib/cn';
import { describe, type Challenge } from '../../../models/challenge.model';

const instructions = {
	recall: 'Choose a tile for each space. Select a filled space or its tile to clear it.',
	build: 'Tap tiles in order or drag them into place. Select a filled space to remove its tile.',
	odd: 'Select one answer. You can change it before checking.',
	repair: 'Select the incorrect step, then choose its replacement.',
};

const tile =
	'min-h-14 min-w-14 rounded-control border-2 p-3 wrap-anywhere transition-colors duration-(--duration-fast) motion-reduce:transition-none';
const selected = 'border-brand-default bg-brand-subtle text-brand-on-subtle font-semibold';
const normal = 'border-border-control bg-surface-default enabled:hover:bg-surface-muted';

interface Props {
	item: Challenge;
	order: number[];
	answer?: number[];
	/** Keeps the board editable but blocks Check while an answer is being sent. */
	busy?: boolean;
	onCheck: (answer: number[]) => void;
}

export function ChallengeBoard({ item, order, answer, busy = false, onCheck }: Props) {
	const empty = Array<number>(item.slots).fill(-1);
	const [draft, setDraft] = useState(empty);
	const values = answer ?? draft;
	const locked = !!answer;
	const slots = item.game === 'build' || item.game === 'recall';
	const complete = !values.includes(-1);

	function place(id: number, index: number) {
		if (locked || index < 0 || !order.includes(id)) return;
		setDraft(values.map((value, i) => (i === index ? id : value === id ? -1 : value)));
	}

	return (
		<>
			<p className="text-text-subtle">{instructions[item.game]}</p>
			<section
				aria-label="Challenge"
				className="space-y-5 rounded-container border border-border-default bg-surface-default p-4 md:p-6"
			>
				{item.steps && (
					<div className="grid gap-2">
						{item.steps.map((step, i) => (
							<button
								key={i}
								type="button"
								disabled={locked}
								className={cn(
									tile,
									'flex items-center gap-3 text-left',
									values[0] === i ? selected : normal,
								)}
								aria-pressed={values[0] === i}
								onClick={() => {
									if (values[0] !== i) setDraft([i, -1]);
								}}
							>
								<span className="type-numeric">{i + 1}</span>
								<span className="flex-1">{step}</span>
								{values[0] === i && <Check aria-hidden="true" className="size-4" />}
							</button>
						))}
					</div>
				)}
				{slots && (
					<div className="flex flex-wrap gap-2" role="group" aria-label="Your answer">
						{values.map((id, i) => (
							<button
								type="button"
								key={i}
								className={cn(
									tile,
									'flex flex-1 items-center justify-center gap-2',
									id < 0
										? 'border-dashed border-border-control bg-surface-muted'
										: selected,
								)}
								aria-label={
									id < 0
										? 'Empty space ' + (i + 1)
										: (locked ? 'Answer ' : 'Remove ') +
											item.choices[id] +
											' from space ' +
											(i + 1)
								}
								disabled={locked}
								onDragOver={(event) => {
									if (item.game === 'build') event.preventDefault();
								}}
								onDrop={(event) => {
									event.preventDefault();
									const data = event.dataTransfer.getData(
										'application/x-arcade-tile',
									);
									if (item.game === 'build' && data) place(Number(data), i);
								}}
								onClick={() => setDraft(values.map((v, j) => (j === i ? -1 : v)))}
							>
								{id < 0 ? (
									<span className="type-numeric">{i + 1}</span>
								) : (
									<>
										{item.choices[id]}
										{!locked && <X aria-hidden="true" className="size-4" />}
									</>
								)}
							</button>
						))}
					</div>
				)}
				{(!item.steps || values[0] >= 0) && (
					<>
						{item.steps && (
							<h2 className="type-h3">Replace step {values[0] + 1} with</h2>
						)}
						<div
							className="grid gap-3 sm:grid-cols-2"
							role="group"
							aria-label="Choices"
						>
							{order.map((id) => {
								const chosen = slots
									? values.includes(id)
									: values[item.slots - 1] === id;
								return (
									<button
										type="button"
										key={id}
										className={cn(
											tile,
											'flex items-center justify-center gap-2',
											chosen ? selected : normal,
										)}
										aria-pressed={chosen}
										disabled={locked || (slots && complete && !chosen)}
										draggable={!locked && item.game === 'build' && !chosen}
										onDragStart={(event) =>
											event.dataTransfer.setData(
												'application/x-arcade-tile',
												String(id),
											)
										}
										onClick={() => {
											if (slots && chosen)
												setDraft(values.map((v) => (v === id ? -1 : v)));
											else if (slots) place(id, values.indexOf(-1));
											else setDraft(item.steps ? [values[0], id] : [id]);
										}}
									>
										{chosen && (
											<Check aria-hidden="true" className="size-4 shrink-0" />
										)}
										{item.choices[id]}
									</button>
								);
							})}
						</div>
					</>
				)}
				<p className="sr-only" role="status">
					{complete
						? describe(item, values)
						: values.filter((v) => v >= 0).length + ' of ' + item.slots + ' selected'}
				</p>
			</section>
			{!locked && (
				<footer className="sticky bottom-0 flex flex-wrap justify-between gap-2 border-t border-border-default bg-background-sunken py-3">
					<Button
						size="lg"
						variant="ghost"
						disabled={values.every((v) => v < 0)}
						onClick={() => setDraft(empty)}
					>
						<RotateCcw aria-hidden="true" />
						Reset
					</Button>
					<Button
						size="lg"
						disabled={!complete || busy}
						aria-busy={busy}
						onClick={() => onCheck(values)}
					>
						Check
					</Button>
				</footer>
			)}
		</>
	);
}
