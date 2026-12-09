using System.ComponentModel.DataAnnotations;

namespace QuizMate.Contracts.QuizReviews.Requests
{
    public sealed class UpdateQuizReviewRequest
    {
        [Range(1, 5)]
        public int Rating { get; set; }

        [MaxLength(1000)]
        public string? Comment { get; set; }
    }
}
