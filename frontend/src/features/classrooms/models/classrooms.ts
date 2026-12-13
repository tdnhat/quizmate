import type { EducationStage } from '@/shared/types/enums';
export type MemberStatus = 'Pending' | 'Active';
export interface Classroom {
	id: number;
	teacherId: number;
	teacherDisplayName: string;
	name: string;
	description: string | null;
	educationStage: EducationStage;
	curriculumId: number | null;
	gradeId: number | null;
	subjectId: number | null;
	subjectName: string | null;
	joinCode: string;
	requireApproval: boolean;
	isArchived: boolean;
	membershipStatus: MemberStatus | null;
	activeMemberCount: number;
	pendingMemberCount: number;
	groupCount: number;
	createdAt: string;
}
export interface Member {
	id: number;
	classroomId: number;
	studentId: number;
	userName: string;
	displayName: string;
	avatarUrl: string;
	status: MemberStatus;
	joinedAt: string;
}
export interface Group {
	id: number;
	classroomId: number;
	name: string;
	description: string | null;
	studentIds: number[];
	createdAt: string;
}
export interface JoinResult {
	classroomId: number;
	classroomName: string;
	status: MemberStatus;
}
export interface ClassroomFilter {
	page: number;
	pageSize: number;
	search: string;
	includeArchived: boolean;
}
export type SaveClassroom = Pick<
	Classroom,
	'name' | 'description' | 'curriculumId' | 'gradeId' | 'subjectId' | 'requireApproval'
> & { educationStage: number };
export type SaveGroup = Pick<Group, 'name' | 'description'>;
