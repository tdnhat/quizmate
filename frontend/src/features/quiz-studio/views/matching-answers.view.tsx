import { useState, type ReactNode } from 'react';
import { ArrowDown, ArrowUp, Trash2 } from '@/shared/icons';
import { ConfirmDialog } from '@/shared/ui/confirm-dialog';
import { RowActions } from '@/shared/ui/row-actions';
import { Button } from '@/shared/ui/button';
import { QUIZ_STUDIO_MESSAGES as M } from '../configurations/messages.const';

const copy = M.matching;
const dragType = 'application/x-quizmate-match';

interface Props {
	rows: { id: string; left: ReactNode; right: ReactNode; linked: boolean }[];
	disabled: boolean;
	onConnect: (from: string, to: string) => void;
	onMove: (from: number, to: number) => void;
	onRemove?: (index: number) => void;
	onDisconnect: (index: number) => void;
}

export function MatchingAnswersView({ rows, disabled, onConnect, onMove, onRemove, onDisconnect }: Props) {
	const [selected, setSelected] = useState<string>();
	const [drag, setDrag] = useState<string>();
	const [pending, setPending] = useState<{ id: string; remove: boolean }>();
	const [notice, setNotice] = useState('');
	const active = rows.findIndex((row) => row.id === (drag ?? selected));
	const target = rows.findIndex((row) => row.id === pending?.id);
	const title = pending?.remove ? copy.remove(target + 1) : copy.clearRight(target + 1);

	function cancel() {
		setSelected(undefined);
		setDrag(undefined);
		setNotice('');
	}

	function connect(id: string) {
		const to = rows.findIndex((row) => row.id === id);
		if (disabled || active < 0 || to < 0) return;
		cancel();
		if (active === to) return;
		onConnect(rows[active].id, id);
		setNotice(copy.swapped(active + 1, to + 1));
	}

	return (
		<div className="min-w-0 space-y-2" onKeyDown={(event) => {
			if (event.key === 'Escape' && active >= 0) {
				event.preventDefault();
				cancel();
			}
		}}>
			<div className="flex items-center justify-between gap-2 text-sm text-text-secondary">
				<span role="status">{active >= 0 ? copy.pick(active + 1) : notice}</span>
				{active >= 0 && (
					<Button type="button" variant="ghost" className="min-h-11" onClick={cancel}>
						{copy.cancel}
					</Button>
				)}
			</div>
			{rows.map((row, i) => (
				<div key={row.id} className="flex min-w-0 items-start gap-1 rounded-container border border-border-default p-1">
					<div className="grid min-w-0 flex-1 grid-cols-1 gap-1 @lg:grid-cols-2">
						<div className="flex min-w-0 items-center gap-1">
							<Button type="button" variant={active === i ? 'default' : 'outline'}
								className="min-h-11 min-w-11 shrink-0 px-2 enabled:cursor-grab enabled:active:cursor-grabbing disabled:cursor-not-allowed"
								aria-label={copy.select(i + 1)} aria-pressed={active === i}
								disabled={disabled} draggable={!disabled}
								onDragStart={(event) => {
									event.dataTransfer.setData(dragType, row.id);
									setSelected(undefined);
									setDrag(row.id);
								}}
								onDragEnd={() => setDrag(undefined)}
								onClick={() => {
									cancel();
									if (active !== i) setSelected(row.id);
								}}>
								{i + 1}
							</Button>
							<div className="min-w-0 flex-1">{row.left}</div>
						</div>
						<div className="flex min-w-0 items-center gap-1"
							onDragOver={(event) => {
								if (drag && !disabled) event.preventDefault();
							}}
							onDrop={(event) => {
								if (!drag) return;
								event.preventDefault();
								if (event.dataTransfer.getData(dragType) === drag) connect(row.id);
							}}>
							{active >= 0 ? (
								<Button type="button" variant="outline" className="min-h-11 min-w-11 shrink-0 px-2"
									aria-label={copy.connect(i + 1)} disabled={disabled}
									onClick={() => connect(row.id)}>
									<span aria-hidden="true">↔</span>{i + 1}
								</Button>
							) : (
								<span aria-hidden="true" className="w-11 shrink-0 text-center text-text-secondary">
									{row.linked ? '→' : '⋯'} {i + 1}
								</span>
							)}
							<div className="min-w-0 flex-1">{row.right}</div>
						</div>
					</div>
					<RowActions ariaLabel={copy.actions(i + 1)} className="size-11 md:size-11" disabled={disabled}
						items={[
							{ key: 'up', label: M.fields.moveUp, icon: ArrowUp, disabled: i === 0,
								onSelect: () => onMove(i, i - 1) },
							{ key: 'down', label: M.fields.moveDown, icon: ArrowDown, disabled: i === rows.length - 1,
								onSelect: () => onMove(i, i + 1) },
							{ key: 'clearRight', label: copy.clearRight(i + 1), icon: Trash2, disabled: !row.linked,
								onSelect: () => setPending({ id: row.id, remove: false }) },
							{ key: 'remove', label: copy.remove(i + 1), icon: Trash2, tone: 'danger', disabled: !onRemove,
								onSelect: () => setPending({ id: row.id, remove: true }) },
						]}
					/>
				</div>
			))}
			{pending && target >= 0 && (
				<ConfirmDialog open tone="danger" title={title} confirmText={title}
					message={pending.remove ? copy.removeNote : copy.disconnectNote}
					onOpenChange={(open) => { if (!open) setPending(undefined); }}
					onConfirm={() => {
						if (disabled) return;
						cancel();
						if (pending.remove) onRemove?.(target);
						else onDisconnect(target);
						setPending(undefined);
					}}
				/>
			)}
		</div>
	);
}
