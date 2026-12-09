using System.ComponentModel.DataAnnotations;

namespace QuizMate.Contracts.QuizReviews.Requests
{
    public sealed class UpdateQuizReviewRequest
    {
        /// <summary>From 1 to 5. A missing rating binds as 0 and fails the range check.</summary>
        [Range(1, 5)]
        public int Rating { get; set; }

        [MaxLength(1000)]
        public string? Comment { get; set; }
    }
}
