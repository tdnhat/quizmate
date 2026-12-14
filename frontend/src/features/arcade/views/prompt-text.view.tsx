import { Fragment } from 'react';
import { ARCADE_MESSAGES } from '../configurations/messages.const';
import { splitBlanks } from '../utils/board-draft';

/** A prompt as read text: each ___ space shows as a line and is read as "blank". */
export function PromptText({ prompt, slots }: { prompt: string; slots: number }) {
	const parts = splitBlanks(prompt, slots);
	if (!parts) return prompt;
	return parts.map((part, i) => (
		<Fragment key={i}>
			{part}
			{i < slots && (
				<>
					<span
						aria-hidden="true"
						className="mx-1 inline-block w-12 border-b-2 border-border-control align-baseline"
					/>
					<span className="sr-only">{ARCADE_MESSAGES.board.blank}</span>
				</>
			)}
		</Fragment>
	));
}
