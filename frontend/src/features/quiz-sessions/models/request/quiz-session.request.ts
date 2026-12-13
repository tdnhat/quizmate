import type { AnswerFields } from '@/features/quizzes';

export interface CreateQuizSessionRequest {
	quizId: number;
	classroomId?: number | null;
}

export interface CreateGuestSessionTokenRequest {
	joinCode: string;
	displayName: string;
}

export interface JoinQuizSessionRequest {
	joinCode?: string | null;
}

/** Send the answer field that matches the question type (see `AnswerFields`). */
export interface SubmitQuizSessionAnswerRequest extends AnswerFields {
	questionId: number;
	timeTaken?: number | null;
}
