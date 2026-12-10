using QuizMate.Application.Abstractions;
using QuizMate.Contracts.Quizzes.Requests;
using QuizMate.Contracts.Quizzes.Responses;

namespace QuizMate.Application.Quizzes.Commands.Quizzes
{
    internal interface IQuizCommandService : IFeatureService
    {
        Task<QuizResponse> CreateAsync(CreateQuizRequest request, CancellationToken cancellationToken);

        Task<QuizResponse> UpdateAsync(int id, UpdateQuizRequest request, CancellationToken cancellationToken);

        Task<QuizResponse> SaveDraftAsync(int? quizId, SaveQuizDraftRequest request, CancellationToken cancellationToken);

        Task<QuizPublishResponse> PublishAsync(int id, uint? expectedDraftVersion, CancellationToken cancellationToken);

        Task<QuizResponse> ArchiveAsync(int id, CancellationToken cancellationToken);

        Task<QuizResponse> ReactivateAsync(int id, CancellationToken cancellationToken);

        Task<QuizResponse> SetVisibilityAsync(int id, bool isPublic, CancellationToken cancellationToken);

        Task<QuizResponse> DuplicateAsync(int id, CancellationToken cancellationToken);

        Task DeleteAsync(int id, CancellationToken cancellationToken);
    }
}
