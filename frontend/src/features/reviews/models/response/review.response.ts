export interface QuizReviewResponse {
	id: number;
	quizId: number;
	authorId: number;
	authorDisplayName: string;
	authorAvatarUrl: string;
	rating: number;
	comment: string | null;
	createdAt: string;
	updatedAt: string | null;
}

export interface QuizRatingCountResponse {
	rating: number;
	count: number;
}

export interface GetQuizReviewSummaryResponse {
	quizId: number;
	averageRating: number;
	reviewCount: number;
	ratingCounts: QuizRatingCountResponse[];
}
