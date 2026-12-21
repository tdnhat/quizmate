import { optionLetter } from '../utils/option-letter.utility';
import type { ReactNode } from 'react';
import { QUIZ_STUDIO_MESSAGES as M } from '../configurations/messages.const';

interface Props {
	rows: { id: string; text: string }[];
	disabled: boolean;
	renderRadio: (index: number, label: string) => ReactNode;
	onReplace: () => void;
}

// Interpret a known pair by value, never by position. The original text stays in the form.
function booleanLabel(text: string) {
	switch (text.trim().toLowerCase()) {
		case 'true':
		case 'đúng':
			return M.choice.trueLabel;
		case 'false':
		case 'sai':
			return M.choice.falseLabel;
		default:
			return undefined;
	}
}

export function TrueFalseAnswersView({ rows, disabled, renderRadio, onReplace }: Props) {
	const labels = rows.map((row) => booleanLabel(row.text));
	const standard = labels.length === 2 && labels.every(Boolean) && labels[0] !== labels[1];
	return (
		<div className="space-y-2">
			<div className="grid min-w-0 grid-cols-2 gap-2">
				{rows.map((row, index) => {
					const label = standard ? labels[index]! : row.text.trim() || M.choice.text(optionLetter(index));
					return (
						<label key={row.id}
							className="flex min-h-24 min-w-0 cursor-pointer flex-col items-center justify-center gap-2.5 rounded-[var(--studio-radius-md)] border border-[var(--studio-border-strong)] bg-[var(--studio-surface)] p-3 text-base font-semibold text-[var(--studio-ink)] transition-colors hover:border-[var(--studio-accent-bright)] hover:bg-[var(--studio-hover)] has-checked:border-[var(--studio-accent)] has-checked:bg-[var(--studio-accent-soft)] has-checked:text-[var(--studio-accent-bright)] has-checked:hover:border-[var(--studio-accent-bright)] has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-[var(--studio-accent-bright)] has-disabled:cursor-default @md:min-h-28 @md:flex-row">
							{renderRadio(index, label)}
							<span className="min-w-0 wrap-anywhere">{label}</span>
						</label>
					);
				})}
			</div>
			{!standard && (
				<div className="space-y-2 text-sm text-text-secondary">
					<p>{M.choice.legacy}</p>
					<button data-replace-pair="" type="button" className="studio-btn min-h-11" disabled={disabled} onClick={onReplace}>
						{M.choice.reset}
					</button>
				</div>
			)}
		</div>
	);
}
