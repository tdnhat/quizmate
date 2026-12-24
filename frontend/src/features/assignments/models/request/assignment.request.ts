import type { Assignment } from '../response/assignment.response';

export type AssignmentInput = Pick<
	Assignment,
	| 'title'
	| 'instructions'
	| 'targetGroupId'
	| 'targetStudentIds'
	| 'startAt'
	| 'dueAt'
	| 'maxAttempts'
	| 'shuffleQuestions'
	| 'shuffleAnswers'
	| 'showCorrectAnswersAfterDue'
> & { mode: number; targetType: number };

export interface AssignmentFilter {
	page: number;
	pageSize: number;
	search?: string;
	status?: Assignment['status'];
	mode?: Assignment['mode'];
	upcoming?: boolean;
}

export interface ManagedSubmissionFilter {
	classroom?: string;
	assignment?: string;
	student?: string;
	status?: string;
	page: number;
	pageSize: number;
}
