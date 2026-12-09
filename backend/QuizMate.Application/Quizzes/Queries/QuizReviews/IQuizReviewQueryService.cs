using QuizMate.Application.Abstractions;
using QuizMate.Contracts.Common;
using QuizMate.Contracts.QuizReviews.Responses;

namespace QuizMate.Application.Quizzes.Queries.QuizReviews
{
    internal interface IQuizReviewQueryService : IFeatureService
    {
        Task<PagingResult<QuizReviewResponse>> ListAsync(int quizId, PagingRequest request, CancellationToken cancellationToken);

        Task<QuizReviewResponse> GetByIdAsync(int quizId, int reviewId, CancellationToken cancellationToken);

        Task<GetQuizReviewSummaryResponse> GetSummaryAsync(int quizId, CancellationToken cancellationToken);
    }
}
