using QuizMate.Application.Abstractions;
using QuizMate.Contracts.Curriculum.Requests;
using QuizMate.Contracts.Curriculum.Responses;

namespace QuizMate.Application.Curriculum.Commands.Curriculums
{
    internal interface ICurriculumCommandService : IFeatureService
    {
        Task<int> CreateAsync(CreateCurriculumRequest request, CancellationToken cancellationToken);

        Task<int> UpdateAsync(int id, UpdateCurriculumRequest request, CancellationToken cancellationToken);

        Task<ToggleActiveCurriculumItemResponse> ToggleActiveAsync(int id, CancellationToken cancellationToken);

        Task DeleteAsync(int id, CancellationToken cancellationToken);
    }
}
