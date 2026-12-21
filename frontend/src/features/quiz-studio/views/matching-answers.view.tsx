import { useState, type ReactNode } from 'react';
import { ArrowDown, ArrowUp, Trash2 } from '@/shared/icons';
import { ConfirmDialog } from '@/shared/ui/confirm-dialog';
import { RowActions } from '@/shared/ui/row-actions';
import { QUIZ_STUDIO_MESSAGES as M } from '../configurations/messages.const';

const copy = M.matching;

interface Props {
	rows: { id: string; error?: ReactNode; left: ReactNode; right: ReactNode }[];
	disabled: boolean;
	onMove: (from: number, to: number) => void;
	onRemove?: (index: number) => void;
}

export function MatchingAnswersView({ rows, disabled, onMove, onRemove }: Props) {
	const [pending, setPending] = useState<string>();
	const target = rows.findIndex((row) => row.id === pending);
	const title = copy.remove(target + 1);

	return (
		<div className="min-w-0 space-y-3">
			{rows.map((row, i) => (
				<div key={row.id} className="flex min-w-0 items-start gap-1 rounded-container border border-border-default bg-surface-subtle p-2">
					<div className="grid min-w-0 flex-1 grid-cols-1 gap-3 @lg:grid-cols-2">
						{(['left', 'right'] as const).map((side) => (
							<div key={side} className="min-w-0 space-y-1">
								<span aria-hidden="true" className="block text-sm font-semibold text-text-secondary">{copy[side](i + 1)}</span>
								{row[side]}
							</div>
						))}
						{row.error}
					</div>
					<RowActions ariaLabel={copy.actions(i + 1)} className="size-11 md:size-11" disabled={disabled}
						items={[
							{ key: 'up', label: M.fields.moveUp, icon: ArrowUp, disabled: i === 0,
								onSelect: () => onMove(i, i - 1) },
							{ key: 'down', label: M.fields.moveDown, icon: ArrowDown, disabled: i === rows.length - 1,
								onSelect: () => onMove(i, i + 1) },
							{ key: 'remove', label: copy.remove(i + 1), icon: Trash2, tone: 'danger', disabled: !onRemove,
								onSelect: () => setPending(row.id) },
						]}
					/>
				</div>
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
	);
}
