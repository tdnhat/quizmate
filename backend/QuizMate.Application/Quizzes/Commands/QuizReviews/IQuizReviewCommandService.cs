using QuizMate.Application.Abstractions;
using QuizMate.Contracts.QuizReviews.Requests;
using QuizMate.Contracts.QuizReviews.Responses;

namespace QuizMate.Application.Quizzes.Commands.QuizReviews
{
    internal interface IQuizReviewCommandService : IFeatureService
    {
        Task<QuizReviewResponse> SubmitAsync(int quizId, SubmitQuizReviewRequest request, CancellationToken cancellationToken);

        Task<QuizReviewResponse> UpdateAsync(int quizId, int reviewId, UpdateQuizReviewRequest request, CancellationToken cancellationToken);

        Task DeleteAsync(int quizId, int reviewId, CancellationToken cancellationToken);
    }
}
