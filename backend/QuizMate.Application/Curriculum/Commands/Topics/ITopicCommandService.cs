using QuizMate.Application.Abstractions;
using QuizMate.Contracts.Curriculum.Requests;
using QuizMate.Contracts.Curriculum.Responses;

namespace QuizMate.Application.Curriculum.Commands.Topics
{
    internal interface ITopicCommandService : IFeatureService
    {
        Task<int> CreateOfficialAsync(CreateTopicRequest request, CancellationToken cancellationToken);

        Task<int> UpdateOfficialAsync(int id, UpdateTopicRequest request, CancellationToken cancellationToken);

        Task DeleteOfficialAsync(int id, CancellationToken cancellationToken);

        Task<int> CreateCustomAsync(CreateTopicRequest request, CancellationToken cancellationToken);

        Task<int> UpdateCustomAsync(int id, UpdateTopicRequest request, CancellationToken cancellationToken);

        Task DeleteCustomAsync(int id, CancellationToken cancellationToken);

        Task<ToggleActiveCurriculumItemResponse> ToggleActiveAsync(int id, CancellationToken cancellationToken);
    }
}
