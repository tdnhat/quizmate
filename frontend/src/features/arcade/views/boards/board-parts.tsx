import type { ComponentProps, DragEvent, ReactNode } from 'react';
import { Check, CheckCircle2, RotateCcw, XCircle } from '@/shared/icons';
import { Button } from '@/shared/ui/button';
import { cn } from '@/lib/cn';
import { ARCADE_MESSAGES } from '../../configurations/messages.const';
import { DRAG_TYPE } from '../../utils/board-draft';
import { ActionBar } from '../action-bar.view';

const M = ARCADE_MESSAGES.board;

/** Answer tile states follow AnswerOption: never green or red before Check, words with colour after. */
export type TileState = 'idle' | 'selected' | 'correct' | 'incorrect' | 'solution';

const tileBase =
	'flex min-h-14 min-w-14 items-center gap-2 rounded-control border-2 p-3 text-left wrap-anywhere transition-colors duration-(--duration-fast) motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring enabled:cursor-pointer enabled:active:scale-[0.98] disabled:cursor-not-allowed motion-reduce:enabled:active:scale-100';

const tileStates: Record<TileState, string> = {
	idle: 'border-border-control bg-surface-default enabled:hover:bg-surface-muted',
	selected: 'border-brand-default bg-brand-subtle font-semibold text-brand-on-subtle',
	correct: 'border-success-default bg-success-subtle',
	incorrect: 'border-danger-default bg-danger-subtle',
	solution: 'border-dashed border-success-default bg-surface-default',
};

const icons = {
	idle: null,
	selected: Check,
	correct: CheckCircle2,
	incorrect: XCircle,
	solution: CheckCircle2,
} as const;

const defaultLabels: Partial<Record<TileState, string>> = {
	correct: M.states.correct,
	incorrect: M.states.incorrect,
	solution: M.states.solution,
};

function StateIcon({ state }: { state: TileState }) {
	const Icon = icons[state];
	if (!Icon) return null;
	return (
		<Icon
			aria-hidden="true"
			className={cn(
				'size-4 shrink-0',
				state === 'incorrect' && 'text-danger-default',
				(state === 'correct' || state === 'solution') && 'text-success-default',
			)}
		/>
	);
}

interface TileProps extends Omit<ComponentProps<'button'>, 'type'> {
	state?: TileState;
	/** Overrides the review word, such as "Step to fix". */
	stateLabel?: string;
	/** Hides the review word when the board shows one for the whole answer. */
	quiet?: boolean;
	lead?: ReactNode;
}

export function AnswerTile({
	state = 'idle',
	stateLabel,
	quiet = false,
	lead,
	className,
	children,
	...button
}: TileProps) {
	const word = quiet ? undefined : (stateLabel ?? defaultLabels[state]);
	return (
		// In a narrow tile the review word wraps below the answer instead of squeezing it.
		<button
			type="button"
			className={cn(tileBase, 'flex-wrap', tileStates[state], className)}
			{...button}
		>
			{lead}
			<StateIcon state={state} />
			<span className="min-w-0 flex-[1_1_5rem]">{children}</span>
			{word && <span className="type-small shrink-0 font-semibold">{word}</span>}
		</button>
	);
}

interface SlotProps {
	index: number;
	text?: string;
	state?: TileState;
	/** The space the next tile fills. */
	target?: boolean;
	locked: boolean;
	inline?: boolean;
	onSelect: () => void;
	onDropTile?: (id: number) => void;
}

/** One space in a Recall statement or a Build answer. */
export function AnswerSlot({
	index,
	text,
	state = 'idle',
	target = false,
	locked,
	inline = false,
	onSelect,
	onDropTile,
}: SlotProps) {
	const empty = text === undefined;
	const name = empty ? M.emptySpace(index + 1) : M.filledSpace(index + 1, text);
	return (
		<button
			type="button"
			aria-label={
				locked && state !== 'idle' ? `${name}, ${defaultLabels[state] ?? ''}` : name
			}
			aria-pressed={locked ? undefined : target}
			aria-description={target && !locked ? M.target : undefined}
			disabled={locked}
			onClick={onSelect}
			onDragOver={(event) => onDropTile && event.preventDefault()}
			onDrop={(event: DragEvent) => {
				event.preventDefault();
				const id = event.dataTransfer.getData(DRAG_TYPE);
				if (onDropTile && id) onDropTile(Number(id));
			}}
			className={cn(
				tileBase,
				'max-w-full flex-wrap justify-center gap-x-2 gap-y-1',
				inline
					? 'mx-1 inline-flex min-h-11 min-w-24 align-middle'
					: 'min-w-20 flex-1 px-1 sm:min-w-24 sm:px-3',
				empty
					? 'border-dashed border-border-control bg-surface-muted'
					: tileStates[state === 'idle' ? 'selected' : state],
				target &&
					!locked &&
					'border-brand-default bg-brand-subtle text-brand-on-subtle ring-2 ring-focus-ring ring-offset-2',
			)}
		>
			<span className="type-small font-medium">
				{target && !locked && <span aria-hidden="true">→ </span>}
				{M.space(index + 1)}
			</span>
			{!empty && (
				<>
					<StateIcon state={state} />
					<strong className="min-w-0">{text}</strong>
				</>
			)}
		</button>
	);
}

interface FrameProps {
	game: keyof typeof M.instructions;
	instruction?: string;
	locked: boolean;
	busy: boolean;
	complete: boolean;
	/** Read out after each change, such as "2 of 3 spaces filled". */
	status: string;
	hint?: string;
	onCheck: () => void;
	onReset?: () => void;
	onUndo?: () => void;
	canReset?: boolean;
	canUndo?: boolean;
	children: ReactNode;
}

/** The board every game shares: instruction, playing surface and the action bar. */
export function BoardFrame({
	game,
	instruction,
	locked,
	busy,
	complete,
	status,
	hint,
	onCheck,
	onReset,
	onUndo,
	canReset = false,
	canUndo = false,
	children,
}: FrameProps) {
	return (
		<>
			{!locked && (
				<p className="type-small text-text-subtle">{instruction ?? M.instructions[game]}</p>
			)}
			<section
				aria-label={M.label}
				className="space-y-5 sm:rounded-container sm:border sm:border-border-default sm:bg-surface-default sm:p-6"
			>
				<fieldset disabled={busy} className="min-w-0 space-y-4">
					{children}
				</fieldset>
				<p className="sr-only" role="status">
					{status}
				</p>
			</section>
			{!locked && (
				<ActionBar>
					{!complete && !busy && (
						<p
							aria-hidden="true"
							className="type-small mr-auto basis-full text-text-subtle sm:basis-auto"
						>
							{hint ?? status}
						</p>
					)}
					{onUndo && (
						<Button
							size="lg"
							variant="ghost"
							className="max-sm:px-3"
							disabled={busy || !canUndo}
							onClick={onUndo}
						>
							{M.undo}
						</Button>
					)}
					{onReset && (
						<Button
							size="lg"
							variant="ghost"
							className="max-sm:px-3"
							disabled={busy || !canReset}
							onClick={onReset}
						>
							<RotateCcw aria-hidden="true" />
							{M.reset}
						</Button>
					)}
					<Button
						size="lg"
						className="min-w-32 flex-1 sm:ml-auto sm:flex-none"
						disabled={!complete || busy}
						aria-busy={busy}
						onClick={onCheck}
					>
						{busy ? M.checking : ARCADE_MESSAGES.check}
					</Button>
				</ActionBar>
			)}
		</>
	);
}
