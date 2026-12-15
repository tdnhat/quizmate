import type { SkillMapResponse } from '@/features/analytics';

/** A linked child's last 7 days (`GET /api/analytics/children/{studentId}/dashboard`). */
export interface ChildDashboardResponse {
	studentId: number;
	displayName: string;
	studySecondsLast7Days: number;
	quizzesCompletedLast7Days: number;
	assignmentsCompletedLast7Days: number;
	pendingAssignmentsCount: number;
	averagePassRateLast7Days: number;
	skillMap: SkillMapResponse;
}
