export const TARGETS = { WholeClass: 0, Group: 1, SelectedStudents: 2 } as const;
export const MODES = { Practice: 0, Exam: 1 } as const;
export interface AssignmentFilter {
	page: number;
	pageSize: number;
	search?: string;
	status?: Assignment['status'];
	mode?: Assignment['mode'];
}

export interface Assignment {
	id: number;
	classroomId: number;
	classroomName: string;
	quizId: number;
	publishedId: number;
	quizTitle: string;
	createdById: number;
	title: string;
	instructions: string | null;
	targetType: keyof typeof TARGETS;
	targetGroupId: number | null;
	targetStudentIds: number[];
	mode: keyof typeof MODES;
	status: 'Published' | 'Closed';
	startAt: string | null;
	dueAt: string | null;
	maxAttempts: number | null;
	shuffleQuestions: boolean;
	shuffleAnswers: boolean;
	showCorrectAnswersAfterDue: boolean;
	myAttemptCount: number;
	myLatestResultId: number | null;
	canManage: boolean;
	submissionCount: number;
	createdAt: string;
}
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
export interface Cell {
	attemptCount: number;
	bestScore: number | null;
	maxScore: number | null;
	bestPassRate: number | null;
	submissionStatus: 'NotAssigned' | 'NotStarted' | 'Submitted' | 'Late';
}
interface Student {
	studentId: number;
	userName: string;
	displayName: string;
}
export type Submission = Student & Cell & { lastSubmittedAt: string | null; isLate: boolean };
export interface Gradebook {
	classroomId: number;
	assignments: { assignmentId: number; title: string; dueAt: string | null; mode: string }[];
	students: (Student & { cells: (Cell & { assignmentId: number })[] })[];
}
