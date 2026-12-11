using QuizMate.Application.Abstractions;
using QuizMate.Contracts.Curriculum.Responses;
using QuizMate.Domain.Enums;

namespace QuizMate.Application.Curriculum.Queries.Grades
{
    internal interface IGradeQueryService : IFeatureService
    {
        Task<List<GradeResponse>> ListByCurriculumAsync(int curriculumId, EducationStage? educationStage, CancellationToken cancellationToken);

        Task<GradeResponse> GetByIdAsync(int id, CancellationToken cancellationToken);
    }
}
