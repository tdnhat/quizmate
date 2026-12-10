using Microsoft.EntityFrameworkCore;
using QuizMate.Application.Common;
using QuizMate.Contracts.Common;
using QuizMate.Contracts.QuizReviews.Responses;
using QuizMate.Domain.Exceptions;
using QuizMate.Domain.Quizzes.Entities;
using QuizMate.Domain.Quizzes.Repositories;

namespace QuizMate.Application.Quizzes.Queries.QuizReviews
{
    /// <summary>Review reads. Anyone who can read the quiz can read its reviews.</summary>
    internal sealed class QuizReviewQueryService : IQuizReviewQueryService
    {
        private readonly IQuizReviewRepository _quizReviewRepository;
        private readonly IQuizPermissionChecker _quizPermissions;

        public QuizReviewQueryService(IQuizReviewRepository quizReviewRepository
            , IQuizPermissionChecker quizPermissions)
        {
            _quizReviewRepository = quizReviewRepository;
            _quizPermissions = quizPermissions;
        }

        public async Task<PagingResult<QuizReviewResponse>> ListAsync(int quizId, PagingRequest request, CancellationToken cancellationToken)
        {
            await _quizPermissions.EnsureCanReadAsync(quizId, cancellationToken);

            return await _quizReviewRepository.GetQueryByQuiz(quizId)
                .OrderByDescending(review => review.CreatedAt)
                .ThenByDescending(review => review.Id)
                .Select(QuizReviewResponse.GetSelection())
                .ToPagingResultAsync(request, cancellationToken);
        }

        public async Task<QuizReviewResponse> GetByIdAsync(int quizId, int reviewId, CancellationToken cancellationToken)
        {
            await _quizPermissions.EnsureCanReadAsync(quizId, cancellationToken);

            return await _quizReviewRepository.GetQueryByQuiz(quizId)
                    .Where(review => review.Id == reviewId)
                    .Select(QuizReviewResponse.GetSelection())
                    .SingleOrDefaultAsync(cancellationToken)
                ?? throw new NotFoundException("Quiz review not found.");
        }

        public async Task<GetQuizReviewSummaryResponse> GetSummaryAsync(int quizId, CancellationToken cancellationToken)
        {
            await _quizPermissions.EnsureCanReadAsync(quizId, cancellationToken);

            var countsByRating = await _quizReviewRepository.GetQueryByQuiz(quizId)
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
