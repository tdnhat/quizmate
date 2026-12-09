using QuizMate.Application.Abstractions;

namespace QuizMate.Application.Quizzes.Commands.QuizImages
{
    internal interface IQuizImageCleanupService : IFeatureService
    {
        Task DeleteUnusedAsync(IEnumerable<string?> imageUrls, CancellationToken cancellationToken);
    }
}
