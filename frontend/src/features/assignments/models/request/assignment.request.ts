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
