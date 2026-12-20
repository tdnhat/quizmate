import { ARCADE_MESSAGES } from '../configurations/messages.const';
import type { ArcadeGame } from '../models/response/arcade.response';

const M = ARCADE_MESSAGES.board;

/**
 * Matches direct arithmetic/equation prompts authored as `Odd` (e.g. `16 + 3 = ?`, `4 × 5 = ___`,
 * `19 - 3 =`) so they are not mislabeled as "Odd one out" / "Chọn mục khác nhóm".
 */
export function isDirectEquationPrompt(prompt: string): boolean {
	// Only a standalone calculation qualifies. Odd prompts can quote one or more equations.
	const match = /^([^=]+)=\s*(?:\?|_+)?$/.exec(prompt.trim());
	if (!match) return false;
	const expression = match[1].trim();
	return /^[\d\s()+−×÷*/.,:^-]+$/.test(expression) && /\d/.test(expression);
}

export function resolveArcadeItemCopy(item: { game: ArcadeGame; prompt: string }): {
	gameLabel: string;
	instruction: string;
} {
	if (item.game === 'odd' && isDirectEquationPrompt(item.prompt)) {
		return {
			gameLabel: M.singleChoiceLabel,
			instruction: M.singleChoiceInstruction,
		};
	}
	return {
		gameLabel: M.gameNames[item.game],
		instruction: M.instructions[item.game],
	};
}
