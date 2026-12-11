export interface SubmitQuizReviewRequest {
	rating: number;
	comment?: string | null;
}

export interface UpdateQuizReviewRequest {
	rating: number;
	comment?: string | null;
}
