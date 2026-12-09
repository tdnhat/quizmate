using System.Linq.Expressions;
using QuizMate.Contracts.QuizReviews.Responses;
using QuizMate.Domain.Quizzes.Entities;

namespace QuizMate.Application.Quizzes
{
    /// <summary>EF-translatable projections to quiz review responses, shared by the review commands and queries.</summary>
    internal static class QuizReviewProjections
    {
        public static readonly Expression<Func<QuizReview, QuizReviewResponse>> ToResponse = review => new QuizReviewResponse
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
    }
}
