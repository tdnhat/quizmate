import { useDraggable, useDroppable } from '@dnd-kit/core';
import { getBezierPath, Position } from '@xyflow/system';
import { QUIZ_STUDIO_MESSAGES as M } from '../configurations/messages.const';

interface Props {
	id: string;
	number: number;
	disabled: boolean;
	selected: boolean;
	onStart: () => void;
	onFinish: () => void;
}

export function PairLink({ id, number, disabled, selected, onStart, onFinish }: Props) {
	const source = useDraggable({ id: 'left-' + id, disabled });
	const target = useDroppable({ id: 'right-' + id, disabled });
	const [path] = getBezierPath({
		sourceX: 22, sourceY: 22, sourcePosition: Position.Right,
		targetX: source.transform ? 22 + source.transform.x : 74,
		targetY: 22 + (source.transform?.y ?? 0), targetPosition: Position.Left,
	});
	const active = selected || source.isDragging || target.isOver;
	const port = 'flex size-11 items-center justify-center rounded-[var(--studio-radius-sm)] transition-colors hover:bg-[var(--studio-accent-soft)] hover:text-[var(--studio-accent)] focus-visible:outline-2 focus-visible:outline-[var(--studio-accent)]';
	return (
		<div className={`relative flex h-11 w-24 items-center justify-between transition-colors ${active ? 'text-[var(--studio-accent)]' : 'text-[var(--studio-ink-subtle)]'}`}>
			<svg aria-hidden="true" width="96" height="44" className="pointer-events-none absolute inset-0 z-10 overflow-visible">
				<path d={path} fill="none" stroke="currentColor" strokeWidth={active ? 2 : 1.5} strokeDasharray={selected ? '4 3' : undefined} />
			</svg>
			<button type="button" disabled={disabled} ref={source.setNodeRef} {...source.listeners}
				aria-label={M.linkFrom(number)} title={M.linkFrom(number)} aria-pressed={selected}
				className={port + ' touch-none cursor-grab aria-pressed:bg-[var(--studio-accent-soft)] aria-pressed:text-[var(--studio-accent)]'} onClick={onStart}>
				<span className="size-3 rounded-full bg-current" />
			</button>
			<button type="button" disabled={disabled} ref={target.setNodeRef}
				aria-label={M.linkTo(number)} title={M.linkTo(number)}
				className={port + (target.isOver ? ' bg-[var(--studio-accent-soft)] text-[var(--studio-accent)] ring-1 ring-[var(--studio-accent)]' : '')} onClick={onFinish}>
				<span className="size-3 rounded-full border-2 border-current" />
			</button>
		</div>
	);
}
