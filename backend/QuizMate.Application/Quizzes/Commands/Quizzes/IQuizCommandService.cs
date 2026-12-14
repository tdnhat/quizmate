using QuizMate.Application.Abstractions;
using QuizMate.Contracts.Quizzes.Requests;
using QuizMate.Contracts.Quizzes.Responses;

namespace QuizMate.Application.Quizzes.Commands.Quizzes
{
    internal interface IQuizCommandService : IFeatureService
    {
        Task<int> CreateAsync(CreateQuizRequest request, CancellationToken cancellationToken);

        Task<int> UpdateAsync(int id, UpdateQuizRequest request, CancellationToken cancellationToken);

        Task<SaveQuizDraftResponse> SaveDraftAsync(int? quizId, SaveQuizDraftRequest request, CancellationToken cancellationToken);

        Task<int> DiscardDraftAsync(int id, uint expectedDraftVersion, CancellationToken cancellationToken);

        Task<int> ArchiveAsync(int id, uint? expectedDraftVersion, CancellationToken cancellationToken);

        Task<int> ReactivateAsync(int id, CancellationToken cancellationToken);

        Task<int> SetVisibilityAsync(int id, bool isPublic, CancellationToken cancellationToken);

        Task<int> DuplicateAsync(int id, CancellationToken cancellationToken);

        Task DeleteAsync(int id, CancellationToken cancellationToken);
    }
}
