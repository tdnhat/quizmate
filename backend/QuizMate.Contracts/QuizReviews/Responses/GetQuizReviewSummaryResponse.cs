namespace QuizMate.Contracts.QuizReviews.Responses
{
    public sealed class GetQuizReviewSummaryResponse
    {
        public int QuizId { get; set; }

        /// <summary>The mean rating, or 0 when the quiz has no reviews.</summary>
        public double AverageRating { get; set; }

        public int ReviewCount { get; set; }

        /// <summary>One entry per rating from 1 to 5, in ascending order, including ratings nobody gave.</summary>
        public List<QuizRatingCountResponse> RatingCounts { get; set; } = [];
    }

    public sealed class QuizRatingCountResponse
    {
        public int Rating { get; set; }
        public int Count { get; set; }
    }
}
