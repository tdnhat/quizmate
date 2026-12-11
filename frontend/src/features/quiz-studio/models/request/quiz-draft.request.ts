import type { QuestionType, QuizDifficulty } from '@/shared/types/enums';

export interface DraftAnswerRequest {
	id?: number | null;
	text?: string | null;
	isCorrect: boolean;
	explanation?: string | null;
}

export interface DraftQuestionRequest {
	id?: number | null;
	text?: string | null;
	questionType: QuestionType | string;
	points: number;
	timeLimitSeconds?: number | null;
	imageUrl?: string | null;
	explanation?: string | null;
	answers: DraftAnswerRequest[];
}

export interface SaveQuizDraftRequest {
	title: string;
	description?: string | null;
	categoryId: number;
	thumbnailUrl?: string | null;
	timeMinutes?: number | null;
	difficulty: QuizDifficulty | string;
	passingScore: number;
	isPublic: boolean;
	tags: string[];
	questions: DraftQuestionRequest[];
}

export interface UpdateQuizVisibilityRequest {
	isPublic: boolean;
}

export interface GenerateQuizRequest {
	title: string;
	difficulty: QuizDifficulty | string;
	categoryId: number;
	numQuestions: number;
	includeExplanations: boolean;
}
