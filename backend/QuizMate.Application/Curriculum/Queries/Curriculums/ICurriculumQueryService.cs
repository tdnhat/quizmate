using QuizMate.Application.Abstractions;
using QuizMate.Contracts.Curriculum.Responses;

namespace QuizMate.Application.Curriculum.Queries.Curriculums
{
    internal interface ICurriculumQueryService : IFeatureService
    {
        Task<List<CurriculumResponse>> ListAsync(bool includeInactive, CancellationToken cancellationToken);

        Task<CurriculumResponse> GetByIdAsync(int id, bool includeInactive, CancellationToken cancellationToken);
    }
}
