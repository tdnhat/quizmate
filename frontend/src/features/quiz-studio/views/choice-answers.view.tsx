import { optionLetter } from '../utils/option-letter.utility';
import type { ReactNode } from 'react';
import { localize } from '@/lib/language';
import { Check } from '@/shared/icons';
import { SortableAnswer, SortableAnswers } from './sortable-answers.view';

interface Props {
	rows: { id: string; error?: ReactNode; text: ReactNode; control: ReactNode }[];
	disabled: boolean;
	onMove: (from: number, to: number) => void;
	onRemove?: (index: number) => void;
}

export function ChoiceAnswersView({ rows, disabled, onMove, onRemove }: Props) {
	return (
		<SortableAnswers rows={rows} disabled={disabled} onMove={onMove}>
			<div className="space-y-2">
				<div className="flex flex-col gap-3">
					{rows.map((row, index) => (
						<SortableAnswer
							key={row.id}
							id={row.id}
							index={index}
							count={rows.length}
							disabled={disabled}
							onMove={onMove}
							letter={optionLetter(index)}
							onRemove={onRemove && (() => onRemove(index))}
							leadingControl={
								<label className="flex size-10 cursor-pointer items-center justify-center justify-self-center rounded-[var(--studio-radius-sm)] hover:bg-[var(--studio-hover)] has-checked:hover:bg-[var(--studio-accent-soft)] has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-[var(--studio-accent-bright)]">
									{row.control}
								</label>
							}
							className="studio-choice group/option grid min-h-12 min-w-0 grid-cols-[2.5rem_2.25rem_minmax(0,1fr)_auto] items-center gap-x-1 gap-y-1 rounded-[var(--studio-radius-md)] border border-[var(--studio-border-strong)] bg-[var(--studio-surface)] px-1 text-[var(--studio-ink)] transition-colors hover:border-[var(--studio-accent-bright)] has-checked:border-2 has-checked:border-brand-default has-checked:bg-brand-subtle/30 has-checked:text-[var(--studio-ink)] has-checked:hover:border-[var(--studio-accent-bright)] has-[input[aria-invalid=true][type=text]]:border-[var(--studio-error)]"
						>
							{row.text}
							<span className="mr-2 hidden items-center gap-1 rounded-full bg-[var(--studio-success-soft)] px-2 py-0.5 text-[11px] font-medium text-[var(--studio-success)] group-has-checked/option:inline-flex">
								<Check className="size-4 shrink-0" aria-hidden="true" />
								<span className="max-sm:sr-only">
									{localize('Correct', 'Đáp án đúng')}
								</span>
							</span>
							{row.error}
						</SortableAnswer>
					))}
				</div>
			</div>
		</SortableAnswers>
	);
}
