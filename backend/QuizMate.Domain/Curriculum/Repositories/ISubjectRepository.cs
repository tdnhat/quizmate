using QuizMate.Domain.Common;
using QuizMate.Domain.Curriculum.Entities;

namespace QuizMate.Domain.Curriculum.Repositories
{
    public interface ISubjectRepository : IRepository<Subject>
    {
        Task<Subject?> FindByIdAsync(int id, CancellationToken cancellationToken);

        Task<bool> SlugExistsAsync(int gradeId, string slug, int? exceptSubjectId, CancellationToken cancellationToken);

        IQueryable<Subject> GetActiveQuery();

        IQueryable<Subject> GetActiveByGradeQuery(int gradeId);

        Task<bool> ExistsActiveAsync(int id, CancellationToken cancellationToken);

        Task<bool> ExistsAsync(int id, CancellationToken cancellationToken);
    }
}
