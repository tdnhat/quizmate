import { optionLetter } from '../utils/option-letter.utility';
import type { ReactNode } from 'react';
import { ArrowDown, ArrowUp, GripVertical, Trash2 } from '@/shared/icons';
import { RowActions } from '@/shared/ui/row-actions';
import { QUIZ_STUDIO_MESSAGES as M } from '../configurations/messages.const';

const dragType = 'application/x-quizmate-choice';

interface Props {
	rows: { id: string; error?: ReactNode; text: ReactNode; control: ReactNode }[];
	disabled: boolean;
	onMove: (from: number, to: number) => void;
	onRemove?: (index: number) => void;
}

export function ChoiceAnswersView({ rows, disabled, onMove, onRemove }: Props) {
	return (
		<div className="grid min-w-0 grid-cols-[auto_minmax(0,1fr)_2.75rem_3.75rem] items-center gap-x-1 gap-y-2 @md:gap-x-2 @md:grid-cols-[auto_minmax(0,1fr)_2.75rem_6rem]">
			<span aria-hidden="true" className="col-span-3 text-sm font-medium">{M.choice.options}</span>
			<span aria-hidden="true" className="wrap-anywhere text-center text-xs font-medium">{M.fields.correctAnswer}</span>
			{rows.map((row, index) => {
				const letter = optionLetter(index);
				return (
					<div key={row.id} className="col-span-full grid grid-cols-subgrid items-center rounded-container border border-border-default bg-surface-subtle py-2 focus-within:ring-2 focus-within:ring-focus-ring has-[input[aria-invalid=true]]:border-danger-default has-checked:border-success has-checked:bg-success-subtle @sm:px-2"
						onDragOver={(event) => {
							if (!disabled && event.dataTransfer.types.includes(dragType)) event.preventDefault();
						}}
						onDrop={(event) => {
							const id = event.dataTransfer.getData(dragType);
							const from = rows.findIndex((candidate) => candidate.id === id);
							if (disabled || from < 0 || from === index) return;
							event.preventDefault();
							onMove(from, index);
						}}
					>
						<span aria-hidden="true" draggable={!disabled}
							onDragStart={(event) => event.dataTransfer.setData(dragType, row.id)}
							className="flex min-h-11 min-w-7 cursor-grab items-center justify-center gap-1 font-semibold text-brand-on-subtle">
							<GripVertical className="hidden size-4 @sm:block" />
							{letter}
						</span>
						{row.text}
						<RowActions
							ariaLabel={M.choice.actions(letter)}
							className="size-11 md:size-11"
							disabled={disabled}
							items={[
								{ key: 'up', label: M.fields.moveUp, icon: ArrowUp, disabled: !index,
									onSelect: () => onMove(index, index - 1) },
								{ key: 'down', label: M.fields.moveDown, icon: ArrowDown, disabled: index === rows.length - 1,
									onSelect: () => onMove(index, index + 1) },
								...(onRemove ? [{
									key: 'remove', label: M.choice.remove(letter), icon: Trash2, tone: 'danger' as const,
									onSelect: () => onRemove(index),
								}] : []),
							]}
						/>
						<label className="flex size-11 cursor-pointer items-center justify-center justify-self-center rounded-control hover:bg-surface-muted focus-within:outline-2 focus-within:outline-focus-ring has-checked:bg-success-subtle">
							{row.control}
						</label>
						{row.error}
					</div>
				);
			})}
		</div>
	);
}
