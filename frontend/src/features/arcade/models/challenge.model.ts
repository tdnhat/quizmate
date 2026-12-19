import { ARCADE_MESSAGES } from '../configurations/messages.const';

export const gameNames = ARCADE_MESSAGES.board.gameNames;

export interface Challenge {
	id: string;
	game: keyof typeof gameNames;
	prompt: string;
	choices: string[];
	slots: number;
	steps?: string[];
}

export interface Sample extends Challenge {
	// Fixture-only answer key. Boards receive the playable fields only.
	accepted: number[][];
	explanation: string;
}

export interface Topic {
	name: string;
	grade: number;
	subject: string;
	description: string;
	challenges: Sample[];
}

export function describe(item: Challenge, answer: number[]) {
	if (item.steps) return 'Step ' + (answer[0] + 1) + ' → ' + item.choices[answer[1]];
	return answer.map((i) => item.choices[i]).join(' · ');
}
