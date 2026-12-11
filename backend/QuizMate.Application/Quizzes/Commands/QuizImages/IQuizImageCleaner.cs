using QuizMate.Application.Abstractions;

namespace QuizMate.Application.Quizzes.Commands.QuizImages
{
    internal interface IQuizImageCleaner : IFeatureService
    {
        Task DeleteUnusedAsync(IEnumerable<string?> imageUrls, CancellationToken cancellationToken);
    }
}
