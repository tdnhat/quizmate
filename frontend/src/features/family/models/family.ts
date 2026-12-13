import type { SkillMap } from '@/features/analytics';
export interface Person {
	linkId: number;
	displayName: string;
	userName: string;
	avatarUrl: string;
	linkType: 'Invited' | 'ManagedChild';
	linkedAt: string | null;
}
export interface Child extends Person {
	studentId: number;
	isManagedChild: boolean;
}
export interface Parent extends Person {
	parentId: number;
}
export interface Invite {
	linkId: number;
	inviteCode: string;
	expiresAt: string;
}
export interface NewChild {
	username: string;
	displayName: string;
	password: string;
}
export interface Dashboard {
	studentId: number;
	displayName: string;
	studySecondsLast7Days: number;
	quizzesCompletedLast7Days: number;
	assignmentsCompletedLast7Days: number;
	pendingAssignmentsCount: number;
	averagePassRateLast7Days: number;
	skillMap: SkillMap;
}
export interface Digest {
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
export interface DigestFilter {
	digestId?: number;
	studentId?: number;
	unreadOnly: boolean;
	page: number;
}
