using QuizMate.Application.Abstractions;
using QuizMate.Contracts.Curriculum.Responses;
using QuizMate.Domain.Enums;

namespace QuizMate.Application.Curriculum.Queries.Grades
{
    internal interface IGradeQueryService : IFeatureService
    {
        Task<List<GradeResponse>> ListByCurriculumAsync(int curriculumId, EducationStage? educationStage, bool includeInactive, CancellationToken cancellationToken);

        Task<GradeResponse> GetByIdAsync(int id, bool includeInactive, CancellationToken cancellationToken);
    }
}
