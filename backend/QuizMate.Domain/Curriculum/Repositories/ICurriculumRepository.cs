using QuizMate.Domain.Common;
using CurriculumEntity = QuizMate.Domain.Curriculum.Entities.Curriculum;

namespace QuizMate.Domain.Curriculum.Repositories
{
    public interface ICurriculumRepository : IRepository<CurriculumEntity>
    {
        Task<CurriculumEntity?> FindByIdAsync(int id, CancellationToken cancellationToken);

        Task<bool> CodeExistsAsync(string code, int? exceptCurriculumId, CancellationToken cancellationToken);

        IQueryable<CurriculumEntity> GetActiveQuery();

        Task<bool> ExistsAsync(int id, CancellationToken cancellationToken);
    }
}
