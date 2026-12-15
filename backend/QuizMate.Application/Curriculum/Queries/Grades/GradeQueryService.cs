using Microsoft.EntityFrameworkCore;
using QuizMate.Application.Abstractions;
using QuizMate.Contracts.Curriculum.Responses;
using QuizMate.Domain.Curriculum.Repositories;
using QuizMate.Domain.Enums;
using QuizMate.Domain.Exceptions;

namespace QuizMate.Application.Curriculum.Queries.Grades
{
    internal sealed class GradeQueryService : IGradeQueryService
    {
        private readonly ICurrentUser _currentUser;
        private readonly IGradeRepository _gradeRepo;
        private readonly ICurriculumCache _curriculumCache;

        public GradeQueryService(IGradeRepository gradeRepo
            , ICurrentUser currentUser
            , ICurriculumCache curriculumCache)
        {
            _curriculumCache = curriculumCache;
            _currentUser = currentUser;
            _gradeRepo = gradeRepo;
        }

        public Task<List<GradeResponse>> ListByCurriculumAsync(int curriculumId, EducationStage? educationStage, bool includeInactive, CancellationToken cancellationToken)
        {
            var query = (includeInactive && _currentUser.IsAdmin
                ? _gradeRepo.GetQuery().Where(grade => grade.CurriculumId == curriculumId)
                : _gradeRepo.GetActiveQuery(curriculumId)).AsNoTracking();

            if (educationStage.HasValue)
            {
                query = query.Where(grade => grade.EducationStage == educationStage.Value);
            }

            return _curriculumCache.GetAsync($"grades:{curriculumId}:{educationStage}:{includeInactive && _currentUser.IsAdmin}", () =>
                query
                    .OrderBy(grade => grade.DisplayOrder)
                    .ThenBy(grade => grade.Id)
                    .Select(GradeResponse.GetSelection())
                    .ToListAsync(cancellationToken), cancellationToken);
        }

        public async Task<GradeResponse> GetByIdAsync(int id, bool includeInactive, CancellationToken cancellationToken) =>
            await (includeInactive && _currentUser.IsAdmin ? _gradeRepo.GetQuery() : _gradeRepo.GetActiveQuery())
                    .AsNoTracking()
                    .Where(grade => grade.Id == id)
                    .Select(GradeResponse.GetSelection())
                    .FirstOrDefaultAsync(cancellationToken)
                ?? throw new NotFoundException("Grade not found.");
    }
}
