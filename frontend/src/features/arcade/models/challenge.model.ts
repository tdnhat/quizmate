export const gameNames = {
	recall: 'Recall',
	odd: 'Odd one out',
	build: 'Build it',
	repair: 'Find the mistake',
};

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
