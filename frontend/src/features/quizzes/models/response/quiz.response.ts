import type { QuestionType, QuizDifficulty, QuizStatus } from '@/shared/types/enums';

export interface QuizOwnerResponse {
	id: number;
	email: string | null;
	userName: string | null;
	displayName: string;
	avatarUrl: string;
	phoneNumber: string | null;
	role: string;
	createdAt: string;
}

export interface AnswerResponse {
	id: number;
	text: string;
	isCorrect: boolean;
	explanation: string;
}

export interface QuestionResponse {
	id: number;
	text: string;
	questionType: QuestionType | string;
	points: number;
	timeLimitSeconds: number | null;
	imageUrl: string | null;
	explanation: string | null;
	answers: AnswerResponse[];
}

export interface QuizSummaryResponse {
	id: number;
	title: string;
	slug: string;
	description: string | null;
	createdAt: string;
	updatedAt: string | null;
	publishedAt: string | null;
	publishedId: number | null;
	thumbnail: string | null;
	timeMinutes: number | null;
	questionCount: number;
	difficulty: QuizDifficulty | string;
	passingScore: number;
	isPublic: boolean;
	status: QuizStatus | string;
	rating: number;
	completions: number;
	categoryId: number;
	categoryName: string;
	owner: QuizOwnerResponse;
	tags: string[];
}

export interface QuizResponse extends QuizSummaryResponse {
	hasUnpublishedChanges: boolean;
	questions: QuestionResponse[];
}

export interface TakeQuizAnswerResponse {
	id: number;
	text: string;
}

export interface TakeQuizQuestionResponse {
	id: number;
	text: string;
	questionType: QuestionType | string;
	points: number;
	timeLimitSeconds: number | null;
	imageUrl: string | null;
	answers: TakeQuizAnswerResponse[];
}

export interface TakeQuizResponse extends QuizSummaryResponse {
	questions: TakeQuizQuestionResponse[];
}
