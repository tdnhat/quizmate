import { useState, type ReactNode } from 'react';
import { SortableAnswer, SortableAnswers } from './sortable-answers.view';
import { ArrowDown, ArrowUp, Trash2 } from '@/shared/icons';
import { ConfirmDialog } from '@/shared/ui/confirm-dialog';
import { RowActions } from '@/shared/ui/row-actions';
import { QUIZ_STUDIO_MESSAGES as M } from '../configurations/messages.const';

interface Props {
	rows: { id: string; input: ReactNode; acceptance: ReactNode; hasExplanation: boolean }[];
	disabled: boolean;
	onRemove: (index: number) => void;
	onMove: (from: number, to: number) => void;
}

export function FillBlankAnswersView({ rows, disabled, onRemove, onMove }: Props) {
	const [removing, setRemoving] = useState<string>();
	const target = rows.findIndex((row) => row.id === removing);
	return (
		<SortableAnswers rows={rows} disabled={disabled} onMove={onMove}>
			<div className="grid min-w-0 grid-cols-1 gap-2.5 @2xl:grid-cols-2">
				{rows.map((row, i) => (
					<SortableAnswer key={row.id} id={row.id} index={i} count={rows.length}
						disabled={disabled} onMove={onMove} className="flex min-w-0 items-start gap-1.5 py-0.5">
						<div className="min-w-0 flex-1 space-y-1">
							{row.input}
							{row.acceptance}
						</div>
						{rows.length > 1 && (
							<RowActions variant="secondary"
								ariaLabel={M.blank.actions(i + 1)}
								className="size-11 md:size-11"
								disabled={disabled}
								items={[
									{ key: 'up', label: M.fields.moveUp, icon: ArrowUp, disabled: i === 0,
										onSelect: () => onMove(i, i - 1) },
									{ key: 'down', label: M.fields.moveDown, icon: ArrowDown, disabled: i === rows.length - 1,
										onSelect: () => onMove(i, i + 1) },
									{ key: 'remove', label: M.blank.remove(i + 1), icon: Trash2, tone: 'danger',
										onSelect: () => row.hasExplanation ? setRemoving(row.id) : onRemove(i) },
								]}
							/>
						)}
					</SortableAnswer>
				))}
				{target >= 0 && (
					<ConfirmDialog open tone="danger"
						title={M.blank.remove(target + 1)}
						message={M.blank.removeNote}
						confirmText={M.blank.remove(target + 1)}
						onConfirm={() => onRemove(target)}
						onOpenChange={(open) => { if (!open) setRemoving(undefined); }}
					/>
				)}
			</div>
		</SortableAnswers>
	);
}
