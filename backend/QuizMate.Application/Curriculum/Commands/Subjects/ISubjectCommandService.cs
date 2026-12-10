using QuizMate.Application.Abstractions;
using QuizMate.Contracts.Curriculum.Requests;
using QuizMate.Contracts.Curriculum.Responses;

namespace QuizMate.Application.Curriculum.Commands.Subjects
{
    internal interface ISubjectCommandService : IFeatureService
    {
        Task<int> CreateAsync(CreateSubjectRequest request, CancellationToken cancellationToken);

        Task<int> UpdateAsync(int id, UpdateSubjectRequest request, CancellationToken cancellationToken);

        Task<int> ToggleFeaturedAsync(int id, CancellationToken cancellationToken);

        Task<ToggleActiveCurriculumItemResponse> ToggleActiveAsync(int id, CancellationToken cancellationToken);

        Task ReorderAsync(ReorderSubjectsRequest request, CancellationToken cancellationToken);

        Task DeleteAsync(int id, CancellationToken cancellationToken);
    }
}
