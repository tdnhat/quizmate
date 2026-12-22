using QuizMate.Application.Abstractions;

namespace QuizMate.Application.AiChat.Services;

internal interface IStudyTutorContextGuard : IFeatureService
{
    Task EnsureCanAccessAsync(
        int userId,
        bool isAdmin,
        int? resultId,
        int? mistakeEntryId,
        CancellationToken cancellationToken);
}
