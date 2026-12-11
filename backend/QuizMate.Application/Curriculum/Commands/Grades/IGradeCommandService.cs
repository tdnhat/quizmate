using QuizMate.Application.Abstractions;
using QuizMate.Contracts.Curriculum.Requests;
using QuizMate.Contracts.Curriculum.Responses;

namespace QuizMate.Application.Curriculum.Commands.Grades
{
    internal interface IGradeCommandService : IFeatureService
    {
        Task<int> CreateAsync(CreateGradeRequest request, CancellationToken cancellationToken);

        Task<int> UpdateAsync(int id, UpdateGradeRequest request, CancellationToken cancellationToken);

        Task<ToggleActiveCurriculumItemResponse> ToggleActiveAsync(int id, CancellationToken cancellationToken);

        Task DeleteAsync(int id, CancellationToken cancellationToken);
    }
}
