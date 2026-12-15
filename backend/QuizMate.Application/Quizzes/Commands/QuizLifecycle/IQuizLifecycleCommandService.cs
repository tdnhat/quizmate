using QuizMate.Application.Abstractions;

namespace QuizMate.Application.Quizzes.Commands.QuizLifecycle
{
    /// <summary>Status and visibility changes that leave the quiz content alone.</summary>
    internal interface IQuizLifecycleCommandService : IFeatureService
    {
        Task<int> ArchiveAsync(int id, uint? expectedDraftVersion, CancellationToken cancellationToken);

        Task<int> ReactivateAsync(int id, CancellationToken cancellationToken);

        Task<int> SetVisibilityAsync(int id, bool isPublic, CancellationToken cancellationToken);
    }
}
