export interface WeeklyDigestResponse {
	id: number;
	parentId: number;
	studentId: number;
	studentDisplayName: string;
	weekStartUtc: string;
	weekEndUtc: string;
	totalStudySeconds: number;
	quizzesCompleted: number;
	assignmentsCompleted: number;
	averagePassRate: number;
	summaryJson: string;
	isRead: boolean;
	createdAt: string;
}
