export type UserRole = 'User' | 'Admin';

export type QuizDifficulty = 'Beginner' | 'Intermediate' | 'Advanced';

export type QuizStatus = 'Draft' | 'Published' | 'Archived';

export type QuestionType = 'MultipleChoice' | 'SingleChoice' | 'TrueFalse';

export type QuizSessionStatus = 'Waiting' | 'Active' | 'Completed';

export type QuizSessionLiveState = 'Active' | 'BetweenQuestions' | 'ShowingResults' | 'Ended';
