/** One question in the mistake notebook. */
export interface MistakeEntryResponse {
	id: number;
	quizId: number;
	questionId: number;
	questionText: string;
	topicId: number | null;
	topicName: string | null;
	cognitiveLevel: string;
	wrongCount: number;
	isResolved: boolean;
	lastWrongAt: string;
	resolvedAt: string | null;
}
