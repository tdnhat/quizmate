import { useEffect, useRef, useState, type PointerEvent, type ReactNode } from 'react';
import { ArrowDown, ArrowUp, GripVertical, Trash2 } from '@/shared/icons';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/shared/ui/tooltip';
import { ConfirmDialog } from '@/shared/ui/confirm-dialog';
import { IconButton } from '@/shared/ui/icon-button';
import { UI_MESSAGES } from '@/shared/ui/ui-messages.const';
import { QUIZ_STUDIO_MESSAGES as M } from '../configurations/messages.const';

const copy = M.ordering;

interface Props {
	rows: { id: string; input: ReactNode }[];
	disabled: boolean;
	onMove: (from: number, to: number) => void;
	onRemove?: (index: number) => void;
}

export function OrderingAnswersView({ rows, disabled, onMove, onRemove }: Props) {
	const list = useRef<HTMLOListElement>(null);
	const [removing, setRemoving] = useState<string>();
	const target = rows.findIndex((row) => row.id === removing);
	const [drag, setDrag] = useState<{ pointer: number; source: string; over?: string }>();

	const pointer = useRef<{ clientX: number; clientY: number } | null>(null);
	const pointerId = drag?.pointer;
	useEffect(() => {
		const root = list.current;
		if (!root || pointerId === undefined || disabled) return;
		let parent = root.parentElement;
		while (parent && !['auto', 'scroll'].includes(getComputedStyle(parent).overflowY)) {
			parent = parent.parentElement;
		}
		if (!parent) return;
		const scroller = parent;
		let frame: number;
		function scroll() {
			frame = window.requestAnimationFrame(scroll);
			const point = pointer.current;
			if (!point) return;
			const box = scroller.getBoundingClientRect();
			const top = Math.max(0, box.top);
			const bottom = Math.min(window.innerHeight, box.bottom);
			const { clientX: x, clientY: y } = point;
			if (x < box.left || x > box.right || y < top || y > bottom) return;
			const step = y < top + 44 ? -10 : y > bottom - 44 ? 10 : 0;
			if (!step) return;
			const before = scroller.scrollTop;
			scroller.scrollTop += step;
			if (before === scroller.scrollTop) return;
			const over = hit(point);
			setDrag((state) => state && state.over !== over ? { ...state, over } : state);
		}
		frame = window.requestAnimationFrame(scroll);
		return () => window.cancelAnimationFrame(frame);
	}, [pointerId, disabled]);

	function hit(event: Pick<PointerEvent, 'clientX' | 'clientY'>) {
		const row = document.elementFromPoint(event.clientX, event.clientY)?.closest<HTMLElement>('[data-order-row]');
		return row && list.current?.contains(row) ? row.dataset.orderRow : undefined;
	}

	function drop(event: PointerEvent) {
		if (!drag || drag.pointer !== event.pointerId) return;
		setDrag(undefined);
		if (disabled) return;
		const destination = hit(event);
		const from = rows.findIndex((row) => row.id === drag.source);
		const to = rows.findIndex((row) => row.id === destination);
		if (from >= 0 && to >= 0 && from !== to) onMove(from, to);
	}

	return (
		<>
			<ol ref={list} className="min-w-0 space-y-2" aria-label={copy.title}>
				{rows.map((row, i) => (
					<li key={row.id} data-order-row={row.id}
						className={`flex min-w-0 flex-wrap items-center gap-1 rounded-container border p-1 ${drag?.over === row.id
							? 'border-brand-default bg-brand-subtle' : 'border-border-default'}`}>
						<div className="flex min-w-0 basis-full items-center gap-1 @lg:flex-1">
							<Tooltip delay={300} disabled={disabled || rows.length < 2 || !!drag}>
								<TooltipTrigger>
									<button type="button" data-order-handle disabled={disabled || rows.length < 2}
										aria-label={copy.handle(i + 1)}
										aria-keyshortcuts="ArrowUp ArrowDown"
										onClick={(event) => {
											if (event.detail === 0) event.currentTarget.parentElement?.querySelector('input')?.focus();
										}}
										className="flex min-h-11 min-w-11 touch-none select-none items-center justify-center gap-1 rounded-control text-text-secondary focus-visible:outline-2 enabled:cursor-grab enabled:hover:bg-brand-subtle enabled:hover:text-brand-on-subtle enabled:active:cursor-grabbing enabled:active:bg-surface-muted disabled:cursor-not-allowed disabled:opacity-50"
										onPointerDown={(event) => {
											if (disabled || drag || !event.isPrimary || event.button !== 0) return;
											event.currentTarget.focus({ preventScroll: true });
											event.currentTarget.setPointerCapture(event.pointerId);
											pointer.current = null;
											setDrag({ pointer: event.pointerId, source: row.id });
										}}
										onPointerMove={(event) => {
											if (!drag || drag.pointer !== event.pointerId) return;
											pointer.current = { clientX: event.clientX, clientY: event.clientY };
											const over = hit(event);
											if (drag.over !== over) setDrag({ ...drag, over });
										}}
										onPointerUp={drop}
										onPointerCancel={() => setDrag(undefined)}
										onLostPointerCapture={() => setDrag(undefined)}
										onBlur={() => setDrag(undefined)}
										onKeyDown={(event) => {
											if (event.key === 'Escape') setDrag(undefined);
											if (drag || !['ArrowUp', 'ArrowDown'].includes(event.key)) return;
											event.preventDefault();
											const next = i + (event.key === 'ArrowUp' ? -1 : 1);
											if (rows[next]) onMove(i, next);
										}}>
										<GripVertical className="size-4" aria-hidden="true" />
										{i + 1}
									</button>
								</TooltipTrigger>
								<TooltipContent>{copy.handle(i + 1)}</TooltipContent>
							</Tooltip>
							<div className="min-w-0 flex-1">{row.input}</div>
						</div>
						<div className="ml-auto flex items-center">
							<IconButton type="button" className="size-11 md:size-11" label={copy.up(i + 1)}
								disabled={disabled || i === 0} disabledReason={disabled ? undefined : UI_MESSAGES.firstItem}
								onClick={() => onMove(i, i - 1)}>
								<ArrowUp className="size-4" aria-hidden="true" />
							</IconButton>
							<IconButton type="button" className="size-11 md:size-11" label={copy.down(i + 1)}
								disabled={disabled || i === rows.length - 1} disabledReason={disabled ? undefined : UI_MESSAGES.lastItem}
								onClick={() => onMove(i, i + 1)}>
								<ArrowDown className="size-4" aria-hidden="true" />
							</IconButton>
							{onRemove && (
								<IconButton type="button" className="size-11 md:size-11" label={copy.remove(i + 1)}
									disabled={disabled} onClick={() => setRemoving(row.id)}>
									<Trash2 className="size-4 text-text-muted" aria-hidden="true" />
								</IconButton>
							)}
						</div>
					</li>
				))}
			</ol>
			{target >= 0 && onRemove && (
				<ConfirmDialog open tone="danger" title={copy.remove(target + 1)}
					message={copy.removeNote} confirmText={copy.remove(target + 1)}
					onOpenChange={(open) => { if (!open) setRemoving(undefined); }}
					onConfirm={() => {
						if (!disabled) onRemove(target);
						setRemoving(undefined);
					}}
				/>
			)}
		</>
	);
}
