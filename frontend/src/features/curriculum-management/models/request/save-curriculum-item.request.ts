/** `CreateSubjectRequest` and `UpdateSubjectRequest` share this shape. */
export interface SaveSubjectRequest {
	gradeId: number;
	name: string;
	description?: string | null;
	icon?: string | null;
	colorPreset?: string | null;
	displayOrder: number;
}

export interface SubjectOrderItem {
	subjectId: number;
	displayOrder: number;
}

/** `CreateTopicRequest` and `UpdateTopicRequest` share this shape. */
export interface SaveTopicRequest {
	subjectId: number;
	parentTopicId?: number | null;
	name: string;
	description?: string | null;
	displayOrder: number;
}
