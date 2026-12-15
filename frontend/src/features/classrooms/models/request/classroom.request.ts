import type { Classroom, Group } from '../response/classroom.response';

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
