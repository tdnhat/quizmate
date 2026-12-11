using QuizMate.Domain.Common;
using QuizMate.Domain.Curriculum.Entities;

namespace QuizMate.Domain.Curriculum.Repositories
{
    public interface IGradeRepository : IRepository<Grade>
    {
        Task<Grade?> FindByIdAsync(int id, CancellationToken cancellationToken);

        Task<bool> CodeExistsAsync(int curriculumId, string code, int? exceptGradeId, CancellationToken cancellationToken);

        Task<bool> SlugExistsAsync(int curriculumId, string slug, int? exceptGradeId, CancellationToken cancellationToken);

        IQueryable<Grade> GetActiveQuery(int? curriculumId = null);

        Task<bool> ExistsAsync(int id, CancellationToken cancellationToken);
    }
}
