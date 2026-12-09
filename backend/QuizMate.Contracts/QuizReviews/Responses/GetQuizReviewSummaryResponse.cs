namespace QuizMate.Contracts.QuizReviews.Responses
{
    public sealed class GetQuizReviewSummaryResponse
    {
        public int QuizId { get; set; }

        /// <summary>Zero when the quiz has no reviews.</summary>
        public double AverageRating { get; set; }

        public int ReviewCount { get; set; }

        /// <summary>Ratings 1 through 5 in order, including zero-count buckets.</summary>
        public List<QuizRatingCountResponse> RatingCounts { get; set; } = [];
    }

    public sealed class QuizRatingCountResponse
    {
        public int Rating { get; set; }
        public int Count { get; set; }
    }
}
