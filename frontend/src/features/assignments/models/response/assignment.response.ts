import type { MODES, TARGETS } from '../../configurations/assignment.const';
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
	targetGroupName?: string | null;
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
export type Submission = Student &
	Cell & {
		bestResultId?: number | null;
		isPassed?: boolean | null;
		lastSubmittedAt: string | null;
		isLate: boolean;
	};
export interface Gradebook {
	classroomId: number;
	assignments: { assignmentId: number; title: string; dueAt: string | null; mode: string }[];
	students: (Student & { cells: (Cell & { assignmentId: number })[] })[];
}

export interface ManagedSubmission extends Student {
	classroomId: number;
	classroomName: string;
	assignmentId: number;
	title: string;
	dueAt: string | null;
	submissionStatus: 'Submitted' | 'Late' | 'NotStarted' | 'Overdue';
	attemptCount: number;
	bestScore: number | null;
	maxScore: number | null;
	lastSubmittedAt: string | null;
}
