/** Query for the admin results list (`GET /api/results`). */
export interface ListAllResultsRequest {
	page: number;
	pageSize: number;
	search?: string;
	isPassed?: boolean;
	source?: string;
	sortBy: 'score' | 'attemptedAt';
	isDescending: boolean;
}
