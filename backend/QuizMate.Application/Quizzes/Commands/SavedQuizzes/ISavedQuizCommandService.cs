using QuizMate.Application.Abstractions;
using QuizMate.Contracts.SavedQuizzes.Responses;

namespace QuizMate.Application.Quizzes.Commands.SavedQuizzes
{
    internal interface ISavedQuizCommandService : IFeatureService
    {
        Task<SavedQuizStatusResponse> ToggleAsync(int quizId, CancellationToken cancellationToken);
    }
}
