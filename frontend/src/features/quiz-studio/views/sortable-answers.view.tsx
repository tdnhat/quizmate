import { useEffect, useRef, useState, type ReactNode, type RefObject } from 'react';
import { DndContext, PointerSensor, pointerWithin, useDndContext, useSensor, useSensors } from '@dnd-kit/core';
import { SortableContext, useSortable, rectSortingStrategy } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { localize } from '@/lib/language';
import { GripVertical } from '@/shared/icons';
import { Popover, PopoverContent, PopoverTrigger } from '@/shared/ui/popover';
import { QUIZ_STUDIO_MESSAGES as M } from '../configurations/messages.const';

interface ListProps {
	rows: { id: string }[];
	disabled: boolean;
	onMove: (from: number, to: number) => void;
	children: ReactNode;
	onConnect?: (from: string, to: string) => void;
}

// Pointer-up may arrive before dnd-kit has rendered the last drag-over event.
// Resolve the release against its scroll-aware, untransformed boxes.
function ReleaseTarget({ target }: { target: RefObject<string | null | undefined> }) {
	const { active, droppableRects } = useDndContext();
	useEffect(() => {
		if (!active) return;
		const linking = String(active.id).startsWith('left-');
		const capture = (event: PointerEvent) => {
			target.current = null;
			for (const [id, rect] of droppableRects) {
				if (String(id).startsWith('right-') !== linking) continue;
				if (event.clientX >= rect.left && event.clientX <= rect.right
					&& event.clientY >= rect.top && event.clientY <= rect.bottom) {
					target.current = String(id);
					break;
				}
			}
		};
		window.addEventListener('pointerup', capture, true);
		return () => window.removeEventListener('pointerup', capture, true);
	}, [active, droppableRects, target]);
	return null;
}

export function SortableAnswers({ rows, disabled, onMove, children, onConnect }: ListProps) {
	const target = useRef<string | null | undefined>(undefined);
	const itemLabel = (id: string | number) => {
		const key = String(id);
		const index = rows.findIndex((row) => row.id === key.replace(/^(left|right)-/, ''));
		if (index < 0) return undefined;
		if (key.startsWith('left-')) return M.linkFrom(index + 1);
		if (key.startsWith('right-')) return M.linkTo(index + 1);
		return M.moveRow(index + 1);
	};
	const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 6 } }));
	return (
		<DndContext sensors={sensors}
			accessibility={{ announcements: {
				onDragStart: ({ active }) => itemLabel(active.id),
				onDragOver: ({ over }) => over ? itemLabel(over.id) : undefined,
				onDragEnd: ({ over }) => over ? undefined : localize('No change', 'Không thay đổi'),
				onDragCancel: () => localize('Cancelled', 'Đã hủy'),
			} }}
			collisionDetection={(args) => {
				const linking = String(args.active.id).startsWith('left-');
				return pointerWithin(args).filter(({ id }) => String(id).startsWith('right-') === linking);
			}}
			onDragStart={() => { target.current = undefined; }}
			onDragEnd={({ active, collisions }) => {
				const destination = target.current === undefined ? collisions?.[0]?.id : target.current;
				if (disabled || !destination || active.id === destination) return;
				if (String(active.id).startsWith('left-')) {
					onConnect?.(String(active.id).slice(5), String(destination).slice(6));
					return;
				}
				const from = rows.findIndex(({ id }) => id === active.id);
				const to = rows.findIndex(({ id }) => id === destination);
				if (from >= 0 && to >= 0) onMove(from, to);
			}}>
			<ReleaseTarget target={target} />
			<SortableContext items={rows} strategy={rectSortingStrategy}>
				{children}
			</SortableContext>
		</DndContext>
	);
}

interface RowProps extends Omit<ListProps, 'rows' | 'onConnect'> {
	id: string;
	index: number;
	count: number;
	className: string;
	letter?: string;
	leadingControl?: ReactNode;
	onRemove?: () => void;
}

export function SortableAnswer({ id, index, count, disabled, onMove, children, className, letter, leadingControl, onRemove }: RowProps) {
	const [open, setOpen] = useState(false);
	const locked = disabled || count < 2;
	const { setNodeRef, setActivatorNodeRef, listeners, transform, transition, isDragging } =
		useSortable({ id, disabled: locked });
	const label = letter ? M.choice.actions(letter) : M.moveRow(index + 1);
	const handle = (
		<button ref={setActivatorNodeRef} type="button" disabled={locked} {...listeners}
			aria-label={label} title={label} aria-keyshortcuts="ArrowUp ArrowDown"
			className="flex size-11 shrink-0 touch-none items-center justify-center rounded-[var(--studio-radius-sm)] select-none enabled:cursor-grab hover:bg-[var(--studio-hover)] group-has-checked/option:hover:bg-[var(--studio-accent-soft)] focus-visible:outline-2 focus-visible:outline-[var(--studio-accent-bright)] active:cursor-grabbing"
			onKeyDown={(event) => {
				if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return;
				event.preventDefault();
				const next = index + (event.key === 'ArrowUp' ? -1 : 1);
				if (!locked && !isDragging && next >= 0 && next < count) onMove(index, next);
			}}>
			{letter ? (
				<span className="inline-flex size-6 items-center justify-center rounded border border-[var(--studio-border-strong)] bg-[var(--studio-bg-deep)] font-mono text-[11px] font-semibold text-[var(--studio-ink-muted)] transition-colors group-has-checked/option:border-[var(--studio-accent)] group-has-checked/option:bg-[var(--studio-accent)] group-has-checked/option:text-[var(--text-on-brand)]">
					{letter}
				</span>
			) : (
				<GripVertical aria-hidden="true" className="size-4 text-[var(--studio-ink-subtle)]" />
			)}
		</button>
	);
	return (
		<div ref={setNodeRef} style={{ transform: CSS.Transform.toString(transform), transition }}
			className={className + (isDragging ? ' relative z-10 bg-[var(--studio-surface)] shadow-[var(--studio-shadow-popover)] ring-1 ring-[var(--studio-accent)]' : '')}>
			{leadingControl}
			{letter ? (
				<Popover open={open && !isDragging} onOpenChange={setOpen}>
					<PopoverTrigger>{handle}</PopoverTrigger>
					<PopoverContent className="studio-workbench-overlay grid gap-1.5 border border-[var(--studio-border)] bg-[var(--studio-surface)] p-2 shadow-[var(--studio-shadow-popover)]">
						{[M.fields.moveUp, M.fields.moveDown].map((text, i) => {
							const to = index + (i ? 1 : -1);
							return <button key={text} type="button" className="studio-btn min-h-11 justify-start"
								disabled={locked || to < 0 || to >= count}
								onClick={() => { setOpen(false); onMove(index, to); }}>{text}</button>;
						})}
						{onRemove && <button type="button" disabled={disabled}
							className="studio-btn min-h-11 justify-start text-danger"
							onClick={() => { setOpen(false); onRemove(); }}>{M.choice.remove(letter)}</button>}
					</PopoverContent>
				</Popover>
			) : handle}
			{children}
		</div>
	);
}
