export interface ListMistakesRequest {
	page: number;
	subjectId?: number;
	topicId?: number;
	includeResolved: boolean;
}
