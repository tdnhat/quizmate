export interface CreateQuizSessionRequest {
	quizId: number;
}

export interface CreateGuestSessionTokenRequest {
	joinCode: string;
	displayName: string;
}

export interface JoinQuizSessionRequest {
	joinCode?: string | null;
}

export interface SubmitQuizSessionAnswerRequest {
	questionId: number;
	answerId: number;
	timeTaken?: number | null;
}
