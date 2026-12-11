using Microsoft.EntityFrameworkCore;
using QuizMate.Domain.Curriculum.Entities;
using QuizMate.Domain.Curriculum.Repositories;
using QuizMate.Infrastructure.Data;

namespace QuizMate.Infrastructure.Repositories.Curriculum
{
    public sealed class CurriculumRepository
        : Repository<Domain.Curriculum.Entities.Curriculum>, ICurriculumRepository
    {
        public CurriculumRepository(IDbFactory dbFactory)
            : base(dbFactory)
        {
        }

        public Task<Domain.Curriculum.Entities.Curriculum?> FindByIdAsync(int id, CancellationToken cancellationToken) =>
            DbSet.FirstOrDefaultAsync(curriculum => curriculum.Id == id, cancellationToken);

        public Task<bool> CodeExistsAsync(string code, int? exceptCurriculumId, CancellationToken cancellationToken) =>
            DbSet.AnyAsync(curriculum => curriculum.Code == code && curriculum.Id != exceptCurriculumId, cancellationToken);

        public IQueryable<Domain.Curriculum.Entities.Curriculum> GetActiveQuery() =>
            DbSet.Where(curriculum => curriculum.IsActive);

        public Task<bool> ExistsAsync(int id, CancellationToken cancellationToken) =>
            DbSet.AnyAsync(curriculum => curriculum.Id == id, cancellationToken);
    }
}
