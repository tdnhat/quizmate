namespace QuizMate.Contracts.QuizReviews.Responses
{
    public sealed class GetQuizReviewSummaryResponse
    {
        public int QuizId { get; set; }

        public double AverageRating { get; set; }

        public int ReviewCount { get; set; }

        public List<QuizRatingCountResponse> RatingCounts { get; set; } = [];
    }

    public sealed class QuizRatingCountResponse
    {
        public int Rating { get; set; }
        public int Count { get; set; }
    }
}
