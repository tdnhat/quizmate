export interface ListWeeklyDigestsRequest {
	digestId?: number;
	studentId?: number;
	unreadOnly: boolean;
	page: number;
}
