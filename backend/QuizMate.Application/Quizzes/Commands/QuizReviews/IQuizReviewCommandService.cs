using QuizMate.Application.Abstractions;
using QuizMate.Contracts.QuizReviews.Requests;

namespace QuizMate.Application.Quizzes.Commands.QuizReviews
{
    internal interface IQuizReviewCommandService : IFeatureService
    {
        Task<int> SubmitAsync(int quizId, SubmitQuizReviewRequest request, CancellationToken cancellationToken);

        Task<int> UpdateAsync(int quizId, int reviewId, UpdateQuizReviewRequest request, CancellationToken cancellationToken);

        Task DeleteAsync(int quizId, int reviewId, CancellationToken cancellationToken);
    }
}
