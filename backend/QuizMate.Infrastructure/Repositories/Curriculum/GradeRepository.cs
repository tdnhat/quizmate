using Microsoft.EntityFrameworkCore;
using QuizMate.Domain.Curriculum.Entities;
using QuizMate.Domain.Curriculum.Repositories;
using QuizMate.Infrastructure.Data;

namespace QuizMate.Infrastructure.Repositories.Curriculum
{
    public sealed class GradeRepository
        : Repository<Grade>, IGradeRepository
    {
        public GradeRepository(IDbFactory dbFactory)
            : base(dbFactory)
        {
        }

        public Task<Grade?> FindByIdAsync(int id, CancellationToken cancellationToken) =>
            DbSet.FirstOrDefaultAsync(grade => grade.Id == id, cancellationToken);

        public Task<bool> CodeExistsAsync(int curriculumId, string code, int? exceptGradeId, CancellationToken cancellationToken) =>
            DbSet.AnyAsync(grade => grade.CurriculumId == curriculumId
                && grade.Code == code
                && grade.Id != exceptGradeId, cancellationToken);

        public Task<bool> SlugExistsAsync(int curriculumId, string slug, int? exceptGradeId, CancellationToken cancellationToken) =>
            DbSet.AnyAsync(grade => grade.CurriculumId == curriculumId
                && grade.Slug == slug
                && grade.Id != exceptGradeId, cancellationToken);

        public IQueryable<Grade> GetActiveQuery(int? curriculumId = null) =>
            curriculumId.HasValue
                ? DbSet.Where(grade => grade.IsActive && grade.CurriculumId == curriculumId.Value)
                : DbSet.Where(grade => grade.IsActive);

        public Task<bool> ExistsAsync(int id, CancellationToken cancellationToken) =>
            DbSet.AnyAsync(grade => grade.Id == id, cancellationToken);
    }
}
