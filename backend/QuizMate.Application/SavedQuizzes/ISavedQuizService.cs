using QuizMate.Application.Abstractions;
using QuizMate.Contracts.Common;
using QuizMate.Contracts.Quiz;

namespace QuizMate.Application.SavedQuizzes
{
    internal interface ISavedQuizService : IFeatureService
    {
        Task<bool> ToggleAsync(int quizId, CancellationToken cancellationToken);

        Task<bool> IsSavedAsync(int quizId, CancellationToken cancellationToken);

        Task<PagingResult<QuizSummaryResponse>> ListAsync(QuizQueryObject query, CancellationToken cancellationToken);
    }
}
