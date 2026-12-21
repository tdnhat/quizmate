import { optionLetter } from '../utils/option-letter.utility';
import type { ReactNode } from 'react';
import { Button } from '@/shared/ui/button';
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
							className="flex min-h-24 min-w-0 flex-col bg-surface-subtle text-lg @md:min-h-32 @md:flex-row cursor-pointer items-center justify-center gap-2 rounded-container border border-border-control p-2 font-semibold hover:bg-surface-muted focus-within:outline-2 focus-within:outline-focus-ring has-checked:border-success has-checked:bg-success-subtle has-checked:text-success-foreground has-disabled:cursor-default">
							{renderRadio(index, label)}
							<span className="min-w-0 wrap-anywhere">{label}</span>
						</label>
					);
				})}
			</div>
			{!standard && (
				<div className="space-y-2 text-sm text-text-secondary">
					<p>{M.choice.legacy}</p>
					<Button data-replace-pair="" type="button" variant="outline" className="min-h-11" disabled={disabled} onClick={onReplace}>
						{M.choice.reset}
					</Button>
				</div>
			)}
		</div>
	);
}
