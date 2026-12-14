export interface StartArcadeRequest {
	topicId: number;
	review: boolean;
}

export interface CheckArcadeRequest {
	position: number;
	/** Same ID for every resend of one answer, so the server records it once. */
	requestId: string;
	answer: number[];
}
