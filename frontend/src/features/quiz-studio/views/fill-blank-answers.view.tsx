import { useState, type ReactNode } from 'react';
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
	const [dragging, setDragging] = useState<string>();
	return (
		<div className="grid min-w-0 grid-cols-1 gap-2 @2xl:grid-cols-2">
			{rows.map((row, i) => (
				<div key={row.id}
					className="flex min-w-0 items-start gap-1 rounded-container border border-border-default bg-surface-subtle p-2"
					onDragOver={(event) => {
						if (dragging && !disabled) event.preventDefault();
					}}
					onDrop={(event) => {
						const from = rows.findIndex((item) => item.id === dragging);
						if (disabled || from < 0 || from === i) return;
						event.preventDefault();
						setDragging(undefined);
						onMove(from, i);
					}}
				>
					<span aria-hidden="true" className="flex min-h-11 cursor-grab items-center px-2 font-mono text-sm font-semibold text-brand-on-subtle"
						draggable={!disabled && rows.length > 1}
						onDragStart={(event) => {
							event.dataTransfer.setData('application/x-quizmate-variant', row.id);
							setDragging(row.id);
						}}
						onDragEnd={() => setDragging(undefined)}>
						{i + 1}
					</span>
					<div className="min-w-0 flex-1 space-y-1">
						{row.input}
						{row.acceptance}
					</div>
					{rows.length > 1 && (
						<RowActions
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
				</div>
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
	);
}
