import { useState, type ReactNode } from 'react';
import { ArrowDown, ArrowUp, Trash2 } from '@/shared/icons';
import { ConfirmDialog } from '@/shared/ui/confirm-dialog';
import { PairLink } from './pair-link.view';
import { SortableAnswer, SortableAnswers } from './sortable-answers.view';
import { RowActions } from '@/shared/ui/row-actions';
import { QUIZ_STUDIO_MESSAGES as M } from '../configurations/messages.const';

const copy = M.matching;

interface Props {
	rows: { id: string; error?: ReactNode; left: ReactNode; right: ReactNode }[];
	disabled: boolean;
	onMove: (from: number, to: number) => void;
	onSwap: (from: number, to: number) => void;
	onRemove?: (index: number) => void;
}

export function MatchingAnswersView({ rows, disabled, onMove, onRemove, onSwap }: Props) {
	const [pending, setPending] = useState<string>();
	const target = rows.findIndex((row) => row.id === pending);
	const title = copy.remove(target + 1);

	const [port, setPort] = useState<{ id: string; side: 'left' | 'right' }>();
	function connect(source: string, destination: string) {
		setPort(undefined);
		const from = rows.findIndex((row) => row.id === source);
		const to = rows.findIndex((row) => row.id === destination);
		if (!disabled && from >= 0 && to >= 0 && from !== to) onSwap(from, to);
	}
	function pick(id: string, side: 'left' | 'right') {
		if (port && port.side !== side) connect(port.id, id);
		else setPort(port?.id === id ? undefined : { id, side });
	}

	return (
		<SortableAnswers rows={rows} disabled={disabled} onMove={onMove} onConnect={connect}>
			<div className="min-w-0 space-y-3" onKeyDown={(event) => {
				if (event.key === 'Escape') setPort(undefined);
			}}>
				{rows.map((row, i) => (
					<SortableAnswer key={row.id} id={row.id} index={i} count={rows.length}
						disabled={disabled} onMove={onMove} className="flex min-w-0 items-start gap-1 py-1 @lg:items-center">
						<div className="grid min-w-0 flex-1 grid-cols-1 items-end @lg:grid-cols-[minmax(0,1fr)_6rem_minmax(0,1fr)]">
							<div className="min-w-0 space-y-1">
								<span aria-hidden="true" className="block text-xs font-medium text-[var(--studio-ink-muted)]">{copy.left(i + 1)}</span>
								{row.left}
							</div>
							<PairLink id={row.id} number={i + 1} disabled={disabled} selected={port?.id === row.id}
								onStart={() => pick(row.id, 'left')} onFinish={() => pick(row.id, 'right')} />
							<div className="min-w-0 space-y-1">
								<span aria-hidden="true" className="block text-xs font-medium text-[var(--studio-ink-muted)]">{copy.right(i + 1)}</span>
								{row.right}
							</div>
							{row.error}
						</div>
						<RowActions variant="secondary" ariaLabel={copy.actions(i + 1)} className="size-11 md:size-11" disabled={disabled}
							items={[
								{ key: 'up', label: M.fields.moveUp, icon: ArrowUp, disabled: i === 0,
									onSelect: () => onMove(i, i - 1) },
								{ key: 'down', label: M.fields.moveDown, icon: ArrowDown, disabled: i === rows.length - 1,
									onSelect: () => onMove(i, i + 1) },
								{ key: 'remove', label: copy.remove(i + 1), icon: Trash2, tone: 'danger', disabled: !onRemove,
									onSelect: () => setPending(row.id) },
							]}
						/>
					</SortableAnswer>
				))}
				{pending && target >= 0 && (
					<ConfirmDialog open tone="danger" title={title} confirmText={title}
						message={copy.removeNote}
						onOpenChange={(open) => { if (!open) setPending(undefined); }}
						onConfirm={() => {
							if (disabled) return;
							onRemove?.(target);
							setPending(undefined);
						}}
					/>
				)}
			</div>
		</SortableAnswers>
	);
}
