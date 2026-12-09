using Microsoft.EntityFrameworkCore;
using QuizMate.Application.Abstractions;
using QuizMate.Application.Common;
using QuizMate.Contracts.Common;
using QuizMate.Contracts.QuizReviews.Responses;
using QuizMate.Domain.Entities;
using QuizMate.Domain.Exceptions;
using QuizMate.Domain.Quizzes.Entities;
using QuizMate.Domain.Quizzes.Repositories;
using QuizMate.Domain.Repositories;

namespace QuizMate.Application.Quizzes.Queries.QuizReviews
{
    /// <summary>Review reads. Anyone who can read the quiz can read its reviews.</summary>
    internal sealed class QuizReviewQueryService : IQuizReviewQueryService
    {
        private readonly IQuizReviewRepository _quizReviewRepository;
        private readonly IQuizRepository _quizRepository;
        private readonly ICurrentUser _currentUser;

        public QuizReviewQueryService(IQuizReviewRepository quizReviewRepository
            , IQuizRepository quizRepository
            , ICurrentUser currentUser)
        {
            _quizReviewRepository = quizReviewRepository;
            _quizRepository = quizRepository;
            _currentUser = currentUser;
        }

        /// <summary>Newest reviews first.</summary>
        public async Task<PagingResult<QuizReviewResponse>> ListAsync(int quizId, PagingRequest request, CancellationToken cancellationToken)
        {
            await EnsureQuizIsReadableAsync(quizId, cancellationToken);

            return await _quizReviewRepository.GetQueryByQuiz(quizId)
                .OrderByDescending(review => review.CreatedAt)
                .ThenByDescending(review => review.Id)
                .Select(QuizReviewResponse.GetSelection())
                .ToPagingResultAsync(request, cancellationToken);
        }

        public async Task<QuizReviewResponse> GetByIdAsync(int quizId, int reviewId, CancellationToken cancellationToken)
        {
            await EnsureQuizIsReadableAsync(quizId, cancellationToken);

            return await _quizReviewRepository.GetQueryByQuiz(quizId)
                    .Where(review => review.Id == reviewId)
                    .Select(QuizReviewResponse.GetSelection())
                    .SingleOrDefaultAsync(cancellationToken)
                ?? throw NotFoundException.For(nameof(QuizReview), reviewId);
        }

        public async Task<GetQuizReviewSummaryResponse> GetSummaryAsync(int quizId, CancellationToken cancellationToken)
        {
            await EnsureQuizIsReadableAsync(quizId, cancellationToken);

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

        private async Task EnsureQuizIsReadableAsync(int quizId, CancellationToken cancellationToken)
        {
            int? viewerId = _currentUser.IsAuthenticated ? _currentUser.Id : null;
            var isAdmin = _currentUser.IsAdmin;
            if (!await _quizRepository.AnyAsync(quiz => quiz.Id == quizId &&
                    (quiz.IsPublic || quiz.AppUserId == viewerId || isAdmin), cancellationToken))
            {
                throw NotFoundException.For(nameof(Quiz), quizId);
            }
        }
    }
}
