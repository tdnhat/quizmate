export const PERSONA_VALUES = { Student: 0, Teacher: 1, Parent: 2 } as const;
export type Persona = keyof typeof PERSONA_VALUES;
export type UserRole = 'User' | Persona | 'Admin';

export type QuizDifficulty = 'Beginner' | 'Intermediate' | 'Advanced';

export type QuizStatus = 'Draft' | 'Published' | 'Archived';

export type QuestionType =
	| 'SingleChoice'
	| 'MultipleChoice'
	| 'TrueFalse'
	| 'FillInTheBlank'
	| 'Matching'
	| 'Ordering';

export const QUESTION_TYPES: readonly QuestionType[] = [
	'SingleChoice',
	'MultipleChoice',
	'TrueFalse',
	'FillInTheBlank',
	'Matching',
	'Ordering',
];

/** Backend `EducationStage`: response bodies carry the name, request bodies the number. */
export type EducationStage =
	| 'Primary'
	| 'LowerSecondary'
	| 'UpperSecondary'
	| 'HigherEd'
	| 'Professional';

export const EDUCATION_STAGE_VALUES: Record<EducationStage, number> = {
	Primary: 0,
	LowerSecondary: 1,
	UpperSecondary: 2,
	HigherEd: 3,
	Professional: 4,
};

export type CognitiveLevel = 'Remember' | 'Understand' | 'Apply' | 'Analyze';

export type QuizSessionStatus = 'Waiting' | 'Active' | 'Completed';

export type QuizSessionLiveState = 'Active' | 'BetweenQuestions' | 'ShowingResults' | 'Ended';
