using Microsoft.EntityFrameworkCore;
using QuizMate.Contracts.Curriculum.Responses;
using QuizMate.Domain.Curriculum.Repositories;
using QuizMate.Domain.Enums;
using QuizMate.Domain.Exceptions;

namespace QuizMate.Application.Curriculum.Queries.Grades
{
    internal sealed class GradeQueryService : IGradeQueryService
    {
        private readonly IGradeRepository _gradeRepository;

        public GradeQueryService(IGradeRepository gradeRepository)
        {
            _gradeRepository = gradeRepository;
        }

        public Task<List<GradeResponse>> ListByCurriculumAsync(int curriculumId, EducationStage? educationStage, CancellationToken cancellationToken)
        {
            var query = _gradeRepository.GetQuery(grade => grade.IsActive && grade.CurriculumId == curriculumId)
                .AsNoTracking();

            if (educationStage.HasValue)
            {
                query = query.Where(grade => grade.EducationStage == educationStage.Value);
            }

            return query
                .OrderBy(grade => grade.DisplayOrder)
                .ThenBy(grade => grade.Id)
                .Select(GradeResponse.GetSelection())
                .ToListAsync(cancellationToken);
        }

        public async Task<GradeResponse> GetByIdAsync(int id, CancellationToken cancellationToken) =>
            await _gradeRepository.GetQuery(grade => grade.Id == id && grade.IsActive)
                    .AsNoTracking()
                    .Select(GradeResponse.GetSelection())
                    .FirstOrDefaultAsync(cancellationToken)
                ?? throw new NotFoundException("Grade not found.");
    }
}
