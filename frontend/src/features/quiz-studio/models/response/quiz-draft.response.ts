import type { QuestionType, QuizDifficulty, QuizStatus } from '@/shared/types/enums';
import type { DraftVersion } from '@/shared/types/ids';

export interface DraftQuestionResponse {
	id: number;
	answerIds: number[];
}

export interface SaveQuizDraftResponse {
	id: number;
	draftVersion: DraftVersion;
	status: QuizStatus | string;
	publishedId: number | null;
	hasUnpublishedChanges: boolean;
	questions: DraftQuestionResponse[];
}

export interface QuizPublishResponse {
	trackingId: number;
	quizId: number;
	status: string;
	publishedId: number | null;
	errorMessage: string | null;
	createdAt: string;
	completedAt: string | null;
}

export interface GeneratedQuizAnswerResponse {
	text: string;
	isCorrect: boolean;
	explanation: string | null;
}

export interface GeneratedQuizQuestionResponse {
	text: string;
	questionType: QuestionType | string;
	points: number;
	imageUrl: string | null;
	explanation: string | null;
	answers: GeneratedQuizAnswerResponse[];
}

export interface GeneratedQuizDraftResponse {
	title: string;
	description: string | null;
	categoryId: number;
	difficulty: QuizDifficulty | string;
	timeMinutes: number | null;
	passingScore: number;
	isPublic: boolean;
	tags: string[];
	questions: GeneratedQuizQuestionResponse[];
}

export interface ThumbnailResponse {
	thumbnailUrl: string;
}
