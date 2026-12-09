using Microsoft.EntityFrameworkCore;
using QuizMate.Application.Abstractions;
using QuizMate.Application.Common;
using QuizMate.Contracts.Common;
using QuizMate.Contracts.QuizReviews.Responses;
using QuizMate.Domain.Exceptions;
using QuizMate.Domain.Quizzes.Entities;
using QuizMate.Domain.Quizzes.Repositories;
using QuizMate.Domain.Repositories;

namespace QuizMate.Application.Quizzes.Queries.QuizReviews
{
    /// <summary>Review reads. Anyone who can read the quiz can read its reviews.</summary>
    internal sealed class QuizReviewQueryService(
        IQuizReviewRepository quizReviewRepository,
        IQuizRepository quizRepository,
        ICurrentUser currentUser) : IFeatureService
    {
        /// <summary>Newest reviews first.</summary>
        public async Task<PagingResult<QuizReviewResponse>> ListAsync(int quizId, PagingRequest request, CancellationToken cancellationToken)
        {
            await QuizAccess.EnsureReadableAsync(quizRepository, currentUser, quizId, cancellationToken);

            return await quizReviewRepository.GetQueryByQuiz(quizId)
                .OrderByDescending(review => review.CreatedAt)
                .ThenByDescending(review => review.Id)
                .Select(QuizReviewProjections.ToResponse)
                .ToPagingResultAsync(request, cancellationToken);
        }

        public async Task<QuizReviewResponse> GetByIdAsync(int quizId, int reviewId, CancellationToken cancellationToken)
        {
            await QuizAccess.EnsureReadableAsync(quizRepository, currentUser, quizId, cancellationToken);

            return await quizReviewRepository.GetQueryByQuiz(quizId)
                    .Where(review => review.Id == reviewId)
                    .Select(QuizReviewProjections.ToResponse)
                    .SingleOrDefaultAsync(cancellationToken)
                ?? throw NotFoundException.For(nameof(QuizReview), reviewId);
        }

        public async Task<GetQuizReviewSummaryResponse> GetSummaryAsync(int quizId, CancellationToken cancellationToken)
        {
            await QuizAccess.EnsureReadableAsync(quizRepository, currentUser, quizId, cancellationToken);

            var countsByRating = await quizReviewRepository.GetQueryByQuiz(quizId)
                .GroupBy(review => review.Rating)
                .Select(group => new { Rating = group.Key, Count = group.Count() })
                .ToDictionaryAsync(group => group.Rating, group => group.Count, cancellationToken);

            var reviewCount = countsByRating.Values.Sum();
            return new GetQuizReviewSummaryResponse
            {
                QuizId = quizId,
                ReviewCount = reviewCount,
                AverageRating = reviewCount == 0 ? 0 : countsByRating.Sum(pair => pair.Key * pair.Value) / (double)reviewCount,
                RatingCounts = Enumerable.Range(QuizReview.MinRating, QuizReview.MaxRating - QuizReview.MinRating + 1)
                    .Select(rating => new QuizRatingCountResponse { Rating = rating, Count = countsByRating.GetValueOrDefault(rating) })
                    .ToList(),
            };
        }
    }
}
