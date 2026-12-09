using System.Linq.Expressions;
using QuizMate.Domain.Quizzes.Entities;

namespace QuizMate.Contracts.QuizReviews.Responses
{
    /// <summary>A review as returned by the list and by every review write.</summary>
    public sealed class QuizReviewResponse
    {
        public int Id { get; set; }
        public int QuizId { get; set; }
        public int AuthorId { get; set; }
        public string AuthorDisplayName { get; set; } = string.Empty;
        public string AuthorAvatarUrl { get; set; } = string.Empty;
        public int Rating { get; set; }
        public string? Comment { get; set; }
        public DateTime CreatedAt { get; set; }
        public DateTime? UpdatedAt { get; set; }

        private static readonly Expression<Func<QuizReview, QuizReviewResponse>> Selection = review => new QuizReviewResponse
        {
            Id = review.Id,
            QuizId = review.QuizId,
            AuthorId = review.AuthorId,
            AuthorDisplayName = review.Author.DisplayName,
            AuthorAvatarUrl = review.Author.AvatarUrl,
            Rating = review.Rating,
            Comment = review.Comment,
            CreatedAt = review.CreatedAt,
            UpdatedAt = review.UpdatedAt,
        };

        public static Expression<Func<QuizReview, QuizReviewResponse>> GetSelection() => Selection;
    }
}
