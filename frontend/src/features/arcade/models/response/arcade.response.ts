import type { gameNames } from '../challenge.model';

export type ArcadeGame = keyof typeof gameNames;

export interface ArcadeTopicResponse {
	id: number;
	name: string;
	subject: string;
	grade: string;
	challengeCount: number;
	reviewCount: number;
	lastPlayedAt: string | null;
	/** Latest unfinished session on this topic, if any. */
	activeSessionId: number | null;
}

export interface ArcadeChoiceResponse {
	/** Index in the original content. Answers send these IDs, never display positions. */
	id: number;
	text: string;
}

export interface ArcadeFeedbackResponse {
	position: number;
	answer: number[];
	correct: boolean;
	solution: number[];
	explanation: string;
}

export interface ArcadeItemResponse {
	scene?: string | null;
	position: number;
	isRetry: boolean;
	game: ArcadeGame;
	prompt: string;
	slots: number;
	steps: string[];
	choices: ArcadeChoiceResponse[];
	feedback: ArcadeFeedbackResponse | null;
}

export interface ArcadeSessionResponse {
	id: number;
	topicId: number;
	review: boolean;
	startedAt: string;
	finishedAt: string | null;
	items: ArcadeItemResponse[];
}

export interface ArcadeSummaryResponse {
	id: number;
	topicId: number;
	finishedAt: string;
	total: number;
	firstCorrect: number;
	corrected: number;
	remaining: number;
	mistakes: ArcadeItemResponse[];
	/** Positions of mistakes that were answered correctly in the retry round. */
	correctedPositions: number[];
}

export interface ArcadeHistoryResponse {
	id: number;
	topicId: number;
	finishedAt: string;
	total: number;
	firstCorrect: number;
	corrected: number;
}

export interface TreasureProgress {
	version: number;
	stars: number[];
	coins: number[][];
	ended: boolean;
	run: { level: number; stage: number; solved?: number[] | null; misses: number[] } | null;
}
