export interface CreateRemedialAssignmentRequest {
	topicId: number;
	masteryThreshold: number;
	questionCount: number;
	title: string | null;
	dueAt: string | null;
	mode: number;
}
